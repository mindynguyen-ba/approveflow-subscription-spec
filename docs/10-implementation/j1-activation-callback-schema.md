# J1 physical schema and Data Dictionary delta

[Migration `20261217000100`](../../supabase/migrations/20261217000100_pending_activation_and_callback_outcome.sql) implements [AC-UPG-03.2](../../spec-cards/US-03-confirm-pay-activate.md#7-acceptance-criteria--uat-checklist) and [API-05](../05-data-and-integration/api-contracts.md#2-error-mapping). The canonical [ERD and Data Dictionary](../05-data-and-integration/erd-and-data-dictionary.md) remains the logical baseline.

## 1) Goal

Persist the pending entitlement activation when payment is verified. Preserve the original processing outcome for callback replay and leave one successful payment per SCR.

## 2) Role in pipeline

Payment verification writes `PENDING` and moves the SCR to `ACTIVATION_PENDING` in one transaction. Activation finalizes that attempt and saves the first paid callback outcome in a second transaction. API-06 continues to read live SCR status.

## 3) Input

A signed, validated API-05 callback with payment attempt and provider transaction identifiers. Authorized recovery uses the existing activation retry endpoint and SCR-scoped idempotency key.

## 4) Output

```mermaid
erDiagram
  SUBSCRIPTION_CHANGE_REQUEST ||--o{ ENTITLEMENT_ACTIVATION : owns
  SUBSCRIPTION_CHANGE_REQUEST o|--o{ PAYMENT_ATTEMPT : owns
  PAYMENT_ATTEMPT ||--o{ PAYMENT_WEBHOOK_RECEIPT : receives
  PAYMENT_ATTEMPT ||--o| PAYMENT_CALLBACK_OUTCOME : records
```

| Physical field or constraint | Meaning |
| --- | --- |
| `entitlement_activation.status` · `text NOT NULL` | `PENDING`, `APPLIED` or `FAILED`. The existing failure-reason check still requires a reason for `FAILED` only. |
| `entitlement_activation.started_at` · `timestamptz DEFAULT now()` | Required for `PENDING`. Older terminal activations keep their unknown start as `NULL`. |
| `entitlement_activation.completed_at` · `timestamptz` | `NULL` while pending and required for terminal attempts. When both timestamps exist, completion must be at or after start. |
| `activation_one_pending` | Unique partial index on `change_request_id` for `PENDING`. Existing one-applied and retry-key indexes still enforce their scopes. |
| `payment_callback_outcome.payment_attempt_id` · `uuid PK/FK` | At most one immutable processing outcome per `payment_attempt`. The payment links to the SCR ID and its correlation ID. |
| `payment_callback_outcome.scr_status` · `text NOT NULL` | Original `PAYMENT_FAILED`, `ACTIVATION_FAILED` or `APPLIED`, independent of later recovery. Runtime replay returns this status with the SCR ID, correlation ID and `DUPLICATE_CALLBACK`. |
| `payment_callback_outcome.recorded_at` · `timestamptz NOT NULL DEFAULT now()` | Recording time for new outcomes. Audit event time for historical backfill. |

## 5) Core logic

A failed payment stores its snapshot in the verification transaction. A verified payment creates an attempt that can be finalized once, including through authorized recovery after interruption. Subsequent replays read the snapshot and leave payment, activation and SCR state untouched.

## 6) Dependencies

The existing subscription lock serializes payment and activation commands. Both tables use RLS. `approveflow_runtime` can read and insert callback outcomes. Its activation updates are limited to `status`, `completed_at`, `failure_reason_code` and `idempotency_key`, with the transition enforced from `PENDING` to a terminal state. Browser roles have no write grants on either table. Use a coordinated migration and app switch at the hosted gate so every writer records the new fields.

## 7) Failure modes

A replay can wait briefly for an in-flight result. If the result is still unavailable, API-05 returns its retriable 500 and leaves recovery to the authorized activation command. Migration backfill uses matching receipt and audit evidence to reconstruct known outcomes. An older pending SCR with one successful payment and no activation gets a pending attempt dated to payment confirmation, while its result is recorded after it completes. Historical results without sufficient evidence stay unresolved.
