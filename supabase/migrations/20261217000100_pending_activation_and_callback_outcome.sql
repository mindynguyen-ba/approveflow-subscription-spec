begin;

alter table public.entitlement_activation
  add column started_at timestamptz,
  alter column completed_at drop not null,
  drop constraint entitlement_activation_status_check,
  add constraint entitlement_activation_status_check
    check (status in ('PENDING', 'APPLIED', 'FAILED')),
  add constraint entitlement_activation_lifecycle
    check (
      ((status = 'PENDING') = (completed_at is null))
      and (status <> 'PENDING' or started_at is not null)
      and (completed_at is null or started_at is null or completed_at >= started_at)
    );

-- Existing terminal rows keep their unknown start time. Retain the legacy completion
-- default for an older app build, while explicitly using null for pending inserts.
alter table public.entitlement_activation alter column started_at set default now();
create unique index activation_one_pending on public.entitlement_activation(change_request_id)
  where status = 'PENDING';

insert into public.entitlement_activation (change_request_id, status, started_at, completed_at)
select change.change_request_id, 'PENDING', payment.confirmed_at, null
from public.subscription_change_request change
join public.payment_attempt payment using (change_request_id)
where change.change_type = 'UPGRADE' and change.status = 'ACTIVATION_PENDING'
  and payment.status = 'SUCCESSFUL'
  and not exists (
    select 1 from public.entitlement_activation activation
    where activation.change_request_id = change.change_request_id
  );

create table public.payment_callback_outcome (
  payment_attempt_id uuid primary key references public.payment_attempt(payment_attempt_id),
  scr_status text not null check (scr_status in ('PAYMENT_FAILED', 'ACTIVATION_FAILED', 'APPLIED')),
  recorded_at timestamptz not null default now()
);

-- Reconstruct only outcomes supported by a matching receipt and audit event.
-- For paid attempts use the first terminal activation only if the callback performed it.
-- A later manual retry does not change that result.
with verified as (
  select payment.payment_attempt_id, change.change_request_id, payment.status,
         min(event.event_id) as event_id, min(event.occurred_at) as occurred_at
  from public.payment_attempt payment
  join public.subscription_change_request change using (change_request_id)
  join public.subscription_event event
    on event.change_request_id = change.change_request_id
    and event.correlation_id = change.correlation_id
    and event.details->>'payment_attempt_id' = payment.payment_attempt_id::text
  join public.payment_webhook_receipt receipt
    on receipt.payment_attempt_id = payment.payment_attempt_id
    and receipt.provider_event_id = event.details->>'provider_event_id'
  where change.change_type = 'UPGRADE'
    and ((payment.status = 'FAILED' and event.event_type = 'PAYMENT_FAILED' and event.new_state = 'PAYMENT_FAILED')
      or (payment.status = 'SUCCESSFUL' and event.event_type = 'PAYMENT_VERIFIED' and event.new_state = 'ACTIVATION_PENDING'))
  group by payment.payment_attempt_id, change.change_request_id, payment.status
  having count(*) = 1
), paid_outcome as (
  select verified.payment_attempt_id, event.new_state as scr_status, event.occurred_at
  from verified
  cross join lateral (
    select new_state, occurred_at, actor_id
    from public.subscription_event
    where change_request_id = verified.change_request_id and event_id > verified.event_id
      and ((event_type = 'ACTIVATION_FAILED' and new_state = 'ACTIVATION_FAILED')
        or (event_type = 'ENTITLEMENTS_APPLIED' and new_state = 'APPLIED'))
    order by event_id limit 1
  ) event
  where verified.status = 'SUCCESSFUL' and event.actor_id is null
)
insert into public.payment_callback_outcome (payment_attempt_id, scr_status, recorded_at)
select payment_attempt_id, 'PAYMENT_FAILED', occurred_at from verified where status = 'FAILED'
union all
select payment_attempt_id, scr_status, occurred_at from paid_outcome;

alter table public.payment_callback_outcome enable row level security;
revoke all on public.payment_callback_outcome from public, anon, authenticated, service_role, approveflow_runtime;
grant select, insert on public.payment_callback_outcome to approveflow_runtime;
create policy callback_outcome_server_read on public.payment_callback_outcome
  for select to approveflow_runtime using (true);
create policy callback_outcome_server_insert on public.payment_callback_outcome
  for insert to approveflow_runtime with check (true);

grant update (status, completed_at, failure_reason_code, idempotency_key)
  on public.entitlement_activation to approveflow_runtime;
create policy activation_server_finalize on public.entitlement_activation
  for update to approveflow_runtime using (status = 'PENDING')
  with check (status in ('APPLIED', 'FAILED'));

commit;
