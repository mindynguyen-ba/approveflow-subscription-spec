begin;

create table public.workspace (
  workspace_id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  workspace_name text not null
);

create table public.workspace_membership (
  workspace_id uuid not null references public.workspace(workspace_id),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('OWNER', 'BILLING_ADMIN', 'MEMBER', 'GUEST')),
  active boolean not null default true,
  primary key (workspace_id, user_id)
);

create table public.subscription (
  subscription_id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.workspace(workspace_id),
  current_plan_id text not null references public.plan(plan_id),
  status text not null check (status in ('ACTIVE', 'PAST_DUE', 'RESTRICTED')),
  billing_cycle_start_at timestamptz not null,
  billing_cycle_end_at timestamptz not null,
  check (billing_cycle_end_at > billing_cycle_start_at)
);

create table public.usage_snapshot (
  snapshot_id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspace(workspace_id),
  active_projects integer not null check (active_projects >= 0),
  guest_approvers integer not null check (guest_approvers >= 0),
  storage_gb integer not null check (storage_gb >= 0),
  captured_at timestamptz not null default now()
);
create index usage_snapshot_latest on public.usage_snapshot(workspace_id, captured_at desc);

create table public.invoice (
  invoice_id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.subscription(subscription_id),
  status text not null check (status in ('OPEN', 'PAID', 'PAST_DUE')),
  amount_due bigint not null check (amount_due >= 0),
  currency text not null check (currency = 'VND'),
  grace_expires_at timestamptz
);

create table public.subscription_change_request (
  change_request_id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.subscription(subscription_id),
  source_plan_id text not null references public.plan(plan_id),
  target_plan_id text not null references public.plan(plan_id),
  change_type text not null check (change_type = 'UPGRADE'),
  status text not null check (status in (
    'PAYMENT_PENDING', 'PAYMENT_FAILED', 'ACTIVATION_PENDING', 'ACTIVATION_FAILED', 'APPLIED'
  )),
  requested_by uuid not null,
  idempotency_key uuid not null,
  quote_digest text not null unique,
  quote jsonb not null,
  correlation_id uuid not null unique,
  created_at timestamptz not null default now(),
  effective_at timestamptz,
  completed_at timestamptz,
  unique (subscription_id, idempotency_key),
  check (source_plan_id <> target_plan_id),
  check ((status = 'APPLIED') = (completed_at is not null))
);
create unique index subscription_one_open_change on public.subscription_change_request(subscription_id)
  where status in ('PAYMENT_PENDING', 'PAYMENT_FAILED', 'ACTIVATION_PENDING', 'ACTIVATION_FAILED');

create table public.payment_attempt (
  payment_attempt_id uuid primary key default gen_random_uuid(),
  invoice_id uuid references public.invoice(invoice_id),
  change_request_id uuid references public.subscription_change_request(change_request_id),
  idempotency_key uuid not null unique,
  provider_transaction_id text unique,
  status text not null check (status in ('PENDING', 'SUCCESSFUL', 'FAILED')),
  amount bigint not null check (amount >= 0),
  currency text not null check (currency = 'VND'),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  check (num_nonnulls(invoice_id, change_request_id) = 1),
  check ((status = 'PENDING') = (confirmed_at is null)),
  check ((status = 'PENDING') = (provider_transaction_id is null))
);
create unique index payment_one_pending on public.payment_attempt(change_request_id) where status = 'PENDING';
create unique index payment_one_success on public.payment_attempt(change_request_id) where status = 'SUCCESSFUL';

create table public.payment_webhook_receipt (
  provider_event_id text primary key,
  payment_attempt_id uuid not null references public.payment_attempt(payment_attempt_id),
  payload_digest text not null,
  received_at timestamptz not null default now()
);

create table public.entitlement_activation (
  activation_id uuid primary key default gen_random_uuid(),
  change_request_id uuid not null references public.subscription_change_request(change_request_id),
  status text not null check (status in ('APPLIED', 'FAILED')),
  failure_reason_code text,
  completed_at timestamptz not null default now(),
  check ((status = 'FAILED') = (failure_reason_code is not null))
);
create unique index activation_one_applied on public.entitlement_activation(change_request_id) where status = 'APPLIED';

create table public.subscription_event (
  event_id bigint generated always as identity primary key,
  workspace_id uuid not null references public.workspace(workspace_id),
  subscription_id uuid not null references public.subscription(subscription_id),
  change_request_id uuid references public.subscription_change_request(change_request_id),
  correlation_id uuid not null,
  actor_id uuid,
  event_type text not null,
  previous_state text,
  new_state text,
  details jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);
create index subscription_event_correlation on public.subscription_event(correlation_id, event_id);

alter table public.workspace enable row level security;
alter table public.workspace_membership enable row level security;
alter table public.subscription enable row level security;
alter table public.usage_snapshot enable row level security;
alter table public.invoice enable row level security;
alter table public.subscription_change_request enable row level security;
alter table public.payment_attempt enable row level security;
alter table public.payment_webhook_receipt enable row level security;
alter table public.entitlement_activation enable row level security;
alter table public.subscription_event enable row level security;

revoke all on public.workspace, public.workspace_membership, public.subscription, public.usage_snapshot,
  public.invoice, public.subscription_change_request, public.payment_attempt, public.payment_webhook_receipt,
  public.entitlement_activation, public.subscription_event from public, anon, authenticated;
revoke all on sequence public.subscription_event_event_id_seq from public, anon, authenticated;

-- The server sets a transaction-local role. Only the database operator can
-- assign login roles to it. It can append evidence and cannot rewrite it.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'approveflow_runtime') then
    create role approveflow_runtime nologin;
  end if;
end $$;
grant usage on schema public to approveflow_runtime;
grant select on public.plan, public.plan_entitlement, public.workspace, public.workspace_membership,
  public.subscription, public.usage_snapshot, public.invoice, public.subscription_change_request,
  public.payment_attempt, public.payment_webhook_receipt, public.entitlement_activation to approveflow_runtime;
grant update (current_plan_id) on public.subscription to approveflow_runtime;
grant insert on public.subscription_change_request, public.payment_attempt, public.payment_webhook_receipt,
  public.entitlement_activation, public.subscription_event to approveflow_runtime;
grant update (status, completed_at) on public.subscription_change_request to approveflow_runtime;
grant update (status, provider_transaction_id, confirmed_at) on public.payment_attempt to approveflow_runtime;
grant usage on sequence public.subscription_event_event_id_seq to approveflow_runtime;

create policy plan_server_read on public.plan for select to approveflow_runtime using (true);
create policy entitlement_server_read on public.plan_entitlement for select to approveflow_runtime using (true);
create policy workspace_server_read on public.workspace for select to approveflow_runtime using (true);
create policy membership_server_read on public.workspace_membership for select to approveflow_runtime using (true);
create policy usage_server_read on public.usage_snapshot for select to approveflow_runtime using (true);
create policy invoice_server_read on public.invoice for select to approveflow_runtime using (true);
create policy subscription_server_read on public.subscription for select to approveflow_runtime using (true);
create policy subscription_server_update on public.subscription for update to approveflow_runtime using (true) with check (true);
create policy request_server_read on public.subscription_change_request for select to approveflow_runtime using (true);
create policy request_server_insert on public.subscription_change_request for insert to approveflow_runtime with check (true);
create policy request_server_update on public.subscription_change_request for update to approveflow_runtime using (true) with check (true);
create policy attempt_server_read on public.payment_attempt for select to approveflow_runtime using (true);
create policy attempt_server_insert on public.payment_attempt for insert to approveflow_runtime with check (true);
create policy attempt_server_update on public.payment_attempt for update to approveflow_runtime using (true) with check (true);
create policy receipt_server_read on public.payment_webhook_receipt for select to approveflow_runtime using (true);
create policy receipt_server_insert on public.payment_webhook_receipt for insert to approveflow_runtime with check (true);
create policy activation_server_read on public.entitlement_activation for select to approveflow_runtime using (true);
create policy activation_server_insert on public.entitlement_activation for insert to approveflow_runtime with check (true);
create policy event_server_insert on public.subscription_event for insert to approveflow_runtime with check (true);
commit;
