-- Phase 1 catalogue foundation; unexecuted against Supabase.
-- No subscription lifecycle tables yet. Existing BA specification remains canonical.
begin;
create table public.plan (
  plan_id text primary key,
  plan_code text not null unique,
  plan_name text not null,
  rank integer not null unique check (rank > 0),
  price_per_active_member bigint not null check (price_per_active_member >= 0),
  currency text not null check (currency = 'VND'),
  status text not null check (status in ('ACTIVE','INACTIVE'))
);
create table public.plan_entitlement (
  plan_entitlement_id text primary key,
  plan_id text not null references public.plan(plan_id),
  entitlement_code text not null,
  entitlement_value jsonb not null,
  value_type text not null check (value_type in ('BOOLEAN','NUMBER','TEXT','LEVEL','ACCESS_LEVEL','RETENTION','SET','DURATION')),
  enforcement_type text check (enforcement_type in ('CAP','PERIODIC','RETENTION')),
  unit text,
  unique(plan_id,entitlement_code)
);
alter table public.plan enable row level security;
alter table public.plan_entitlement enable row level security;
revoke all on public.plan, public.plan_entitlement from anon, authenticated;
commit;
