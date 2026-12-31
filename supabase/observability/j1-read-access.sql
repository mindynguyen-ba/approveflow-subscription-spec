-- Additive observability permissions. Run separately from the Supabase migration ledger.
-- The dedicated login starts locked. Install the reviewed five-workspace scope before setting its password and enabling LOGIN.
begin;

create role approveflow_j1_view_owner nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
create role approveflow_j1_grafana nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
grant approveflow_j1_view_owner to current_user with set true;
alter role approveflow_j1_grafana set default_transaction_read_only = on;
alter role approveflow_j1_grafana set statement_timeout = '5s';
alter role approveflow_j1_grafana set lock_timeout = '2s';

create schema approveflow_observability;
revoke all on schema approveflow_observability from public, anon, authenticated, service_role;
grant usage on schema approveflow_observability to approveflow_j1_grafana;
grant usage, create on schema approveflow_observability to approveflow_j1_view_owner;
grant usage on schema public to approveflow_j1_view_owner;

create table approveflow_observability.workspace_scope (
  workspace_id uuid primary key
);
revoke all on approveflow_observability.workspace_scope from public, anon, authenticated, service_role, approveflow_j1_grafana;
grant select (workspace_id) on approveflow_observability.workspace_scope to approveflow_j1_view_owner;

grant select (workspace_id, slug) on public.workspace to approveflow_j1_view_owner;
grant select (subscription_id, workspace_id, current_plan_id) on public.subscription to approveflow_j1_view_owner;
grant select (change_request_id, subscription_id, correlation_id, source_plan_id, target_plan_id,
              change_type, status, created_at, completed_at)
  on public.subscription_change_request to approveflow_j1_view_owner;
grant select (event_id, workspace_id, subscription_id, change_request_id, correlation_id,
              event_type, previous_state, new_state, occurred_at)
  on public.subscription_event to approveflow_j1_view_owner;
grant select (payment_attempt_id, change_request_id, status, amount, currency, created_at, confirmed_at)
  on public.payment_attempt to approveflow_j1_view_owner;
grant select (activation_id, change_request_id, status, started_at, completed_at, failure_reason_code)
  on public.entitlement_activation to approveflow_j1_view_owner;

create policy grafana_j1_workspace_read on public.workspace for select to approveflow_j1_view_owner
  using (workspace_id in (select workspace_id from approveflow_observability.workspace_scope));
create policy grafana_j1_subscription_read on public.subscription for select to approveflow_j1_view_owner
  using (workspace_id in (select workspace_id from approveflow_observability.workspace_scope));
create policy grafana_j1_event_read on public.subscription_event for select to approveflow_j1_view_owner
  using (workspace_id in (select workspace_id from approveflow_observability.workspace_scope));
create policy grafana_j1_request_read on public.subscription_change_request for select to approveflow_j1_view_owner
  using (change_type = 'UPGRADE' and subscription_id in (select subscription_id from public.subscription));
create policy grafana_j1_payment_read on public.payment_attempt for select to approveflow_j1_view_owner
  using (change_request_id in (select change_request_id from public.subscription_change_request));
create policy grafana_j1_activation_read on public.entitlement_activation for select to approveflow_j1_view_owner
  using (change_request_id in (select change_request_id from public.subscription_change_request));

create view approveflow_observability.j1_workspaces
  with (security_barrier = true) as
select w.slug as workspace
from public.workspace w
join approveflow_observability.workspace_scope scope using (workspace_id);

create view approveflow_observability.j1_timeline
  with (security_barrier = true) as
select w.workspace, e.event_id, e.occurred_at, e.event_type, e.previous_state, e.new_state,
       e.correlation_id, e.change_request_id
from public.subscription_event e
join public.subscription s on s.subscription_id = e.subscription_id and s.workspace_id = e.workspace_id
join public.workspace tenant on tenant.workspace_id = e.workspace_id
join approveflow_observability.j1_workspaces w on w.workspace = tenant.slug
left join public.subscription_change_request r on r.change_request_id = e.change_request_id
  and r.subscription_id = e.subscription_id and r.correlation_id = e.correlation_id
where r.change_type = 'UPGRADE'
   or (e.change_request_id is null and e.event_type = 'UPGRADE_QUOTE_CREATED');

create view approveflow_observability.j1_requests
  with (security_barrier = true) as
select w.workspace, r.correlation_id, r.change_request_id, r.status as scr_status,
       r.source_plan_id, r.target_plan_id, s.current_plan_id, r.created_at, r.completed_at
from public.subscription_change_request r
join public.subscription s using (subscription_id)
join public.workspace tenant using (workspace_id)
join approveflow_observability.j1_workspaces w on w.workspace = tenant.slug
where r.change_type = 'UPGRADE';

create view approveflow_observability.j1_payments
  with (security_barrier = true) as
select r.workspace, r.correlation_id, r.change_request_id, p.payment_attempt_id,
       p.status, p.amount, p.currency, p.created_at, p.confirmed_at
from public.payment_attempt p
join approveflow_observability.j1_requests r using (change_request_id);

create view approveflow_observability.j1_activations
  with (security_barrier = true) as
select r.workspace, r.correlation_id, r.change_request_id, a.activation_id,
       a.status, a.started_at, a.completed_at, a.failure_reason_code
from public.entitlement_activation a
join approveflow_observability.j1_requests r using (change_request_id);

alter view approveflow_observability.j1_workspaces owner to approveflow_j1_view_owner;
alter view approveflow_observability.j1_timeline owner to approveflow_j1_view_owner;
alter view approveflow_observability.j1_requests owner to approveflow_j1_view_owner;
alter view approveflow_observability.j1_payments owner to approveflow_j1_view_owner;
alter view approveflow_observability.j1_activations owner to approveflow_j1_view_owner;
revoke create on schema approveflow_observability from approveflow_j1_view_owner;

revoke all on approveflow_observability.j1_workspaces, approveflow_observability.j1_timeline,
  approveflow_observability.j1_requests, approveflow_observability.j1_payments,
  approveflow_observability.j1_activations from public, anon, authenticated, service_role;
grant select on approveflow_observability.j1_workspaces, approveflow_observability.j1_timeline,
  approveflow_observability.j1_requests, approveflow_observability.j1_payments,
  approveflow_observability.j1_activations to approveflow_j1_grafana;

commit;
