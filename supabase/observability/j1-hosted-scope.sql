-- Pending separate approval. Only run on the verified ApproveFlow Demo project after j1-read-access.sql.
-- The Grafana login stays NOLOGIN. Set a private password separately only after privilege checks pass.
begin;
do $$
declare
  approved_slugs constant text[] := array[
    'uat-browser-f463444a-human-happy',
    'uat-browser-f463444a-human-payment',
    'uat-browser-f463444a-human-activation',
    'uat-browser-f463444a-member',
    'uat-browser-f463444a-guest'
  ];
begin
  if exists (select 1 from approveflow_observability.workspace_scope) then
    raise exception 'Expected a newly provisioned, empty workspace scope';
  end if;
  if (select count(*) from public.workspace where slug = any(approved_slugs)) <> cardinality(approved_slugs) then
    raise exception 'Hosted scope must match exactly five approved workspaces';
  end if;
  insert into approveflow_observability.workspace_scope (workspace_id)
  select workspace_id from public.workspace where slug = any(approved_slugs);
end $$;
commit;
