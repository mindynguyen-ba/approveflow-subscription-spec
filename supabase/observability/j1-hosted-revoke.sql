-- Emergency stop for the dedicated hosted reader. Run on the verified demo project only.
-- Preserve the scoped views and all business data for audit and possible reapproval.
begin;
alter role approveflow_j1_grafana nologin password null;
revoke select on approveflow_observability.j1_workspaces, approveflow_observability.j1_timeline,
  approveflow_observability.j1_requests, approveflow_observability.j1_payments,
  approveflow_observability.j1_activations from approveflow_j1_grafana;
revoke usage on schema approveflow_observability from approveflow_j1_grafana;
commit;

-- Close existing sessions as a separate step, after the credential and object grants are disabled.
select pg_terminate_backend(pid)
from pg_stat_activity
where usename = 'approveflow_j1_grafana' and pid <> pg_backend_pid();
