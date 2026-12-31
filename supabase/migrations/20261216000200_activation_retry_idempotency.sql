begin;

alter table public.entitlement_activation add column idempotency_key uuid;
create unique index activation_retry_key
  on public.entitlement_activation (change_request_id, idempotency_key)
  where idempotency_key is not null;

commit;
