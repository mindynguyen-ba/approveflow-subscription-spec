# Hosted Migration & Human UAT Readiness Gate

17 December 2026 ICT · ApproveFlow Demo Free tier · follow-up to local run `bbdcfaae`.

**Hosted migration and automated regression PASS.** Human UAT was pending at this readiness gate. The Product Owner subsequently accepted Journey 1 for the demo environment after Human UAT-01–04 passed. [Human UAT and Product Owner decision](test-evidence.md#human-uat--journey-1--17-december-2026-ict)

## 1) Goal

Move the approved GAP-01/02 schema and backend to the hosted demo, preserve existing evidence and verify Journey 1 before Human UAT.

## 2) Role in pipeline

Run the read-only ledger, schema, receipt and writer checks before migration. Apply the reviewed SQL with the runtime writer fenced. Verify data and privileges, restore the runtime grant and start the updated app on loopback for regression.

## 3) Input

The reviewed migration `20261217000100`, the owner-only hosted profile, verified Session pooler TLS, separate operator and restricted runtime credentials, and the existing synthetic Auth identities. [Physical schema and Data Dictionary](../10-implementation/j1-activation-callback-schema.md) · [Supabase migration workflow](https://supabase.com/docs/guides/deployment/database-migrations)

## 4) Output

**Preflight PASS.** The ledger had the three expected historical versions. All eight receipts reconciled from audit evidence. Four were `APPLIED`, two `PAYMENT_FAILED` and two `ACTIVATION_FAILED`. There were eight terminal activations and zero pending activations. SQL-01–05 returned zero violations. The dry-run selected only `20261217000100`. [Operator preflight](evidence/j1-hosted-migration/operator-preflight.json) · [Restricted runtime preflight](evidence/j1-hosted-migration/runtime-preflight.json) · [Dry-run](evidence/j1-hosted-migration/dry-run.json)

**Migration PASS.** The hosted ledger now includes `20261217000100`. Checksums and row counts matched for all 12 pre-existing public tables, including all eight terminal activation records. The new table contains the eight predicted outcomes. The write fence denied the runtime role switch during migration. The original grant was restored after verifying RLS, constraints and restricted permissions. [Postflight SQL](evidence/j1-hosted-migration/migration-postflight.json)

## 5) Core logic

Fingerprint every existing public table and compare before and immediately after the migration. The old terminal activation checksum excludes the new `started_at` column. Check all eight backfilled outcomes against the preflight projection, then verify ledger, constraints, RLS and runtime privileges.

## 6) Dependencies

The previous Customer App operator and browser runs were loopback-only. The hosted runtime login has a single application role membership and requires `SET LOCAL ROLE` for writes. The writer inventory checks for active application/operator database transactions, database cron and enabled public triggers. During the migration, temporarily revoke that membership, verify that the restricted login can no longer assume the writer role, and restore the same grant after verification. The updated build uses only the restricted hosted profile.

## 7) Failure modes

Stop before applying if the ledger, fingerprints, safe outcome projection, relationship constraints or writer inventory differ. On a migration failure, re-read the ledger and schema. Restore the previous runtime grant if the old schema is intact. Keep writes suspended if migration state is partial or data checks fail, and review the exact discrepancy before recovery. Preserve existing rows and use only a reviewed forward correction if needed.

## Hosted regression

| Check | Result |
| --- | --- |
| API/SQL `0f5a56be` | **PASS.** The three upgrade paths, quote and confirmation validation, RBAC, tenant isolation and SQL-01–05 passed. All 71 API checks, five restart readbacks, two historical replays and one internal sandbox callback matched the runtime logs. [API and SQL](evidence/j1-hosted-migration/api-sql.json) · [Runtime logs](evidence/j1-hosted-migration/api-runtime.jsonl) |
| GAP-01 · AC-UPG-03.2 | **PASS.** A controlled catalogue lock interrupted activation after payment verification. SQL recorded a `PENDING` attempt with a start timestamp and Basic still active. An unresolved duplicate returned the retriable 500. Authorized recovery finalized the same attempt and preserved the one successful payment. A foreign tenant received 403. [Before/after SQL](evidence/j1-hosted-migration/api-sql.json) |
| GAP-02 · API-05 | **PASS.** A concurrent callback pair returned `ACCEPTED` and `DUPLICATE_CALLBACK` with the same `ACTIVATION_FAILED` status. Replays after recovery kept `PAYMENT_FAILED` or `ACTIVATION_FAILED`, including replay with a different event ID for the same payment and replay of two historical receipts. The SCR and correlation identities stayed the same. [Callback responses](evidence/j1-hosted-migration/api-sql.json) |
| Runtime permissions | **PASS.** SQL-01–05 returned zero invalid rows, seven constraint probes were rejected and the runtime role could not update a terminal activation. Browser roles had zero public write grants at migration postflight. [Runtime and schema checks](evidence/j1-hosted-migration/migration-postflight.json) · [Regression probes](evidence/j1-hosted-migration/api-sql.json) |
| Chrome `1627c908` and `0889010e` | **PASS.** All three upgrade paths ran at 1536 and 390 px. Session gates, sign-out, role and tenant access, usage, pricing errors, quote expiry, double confirm and refresh passed. All 118 observed browser responses with request IDs matched runtime logs. No viewport overflow was observed at the sampled states. [Browser run one](evidence/j1-hosted-migration/browser-standard.json) · [Runtime log](evidence/j1-hosted-migration/browser-standard-runtime.jsonl) · [Browser run two](evidence/j1-hosted-migration/browser-recovery.json) · [Runtime log](evidence/j1-hosted-migration/browser-recovery-runtime.jsonl) · [Expired quote](evidence/j1-hosted-migration/quote-expired-mobile.png) |
| DEF-01 · API-01, EX-INT-01 | **PASS.** At both viewport widths, Retry sent a fresh context GET after an injected 500, returned HTTP 200 and restored Basic in the same document. [Mobile error](evidence/j1-hosted-migration/context-error-mobile.png) · [Desktop retry evidence](evidence/j1-hosted-migration/browser-recovery.json) |
| GAP-01 · Browser interruption and recovery | **PASS.** After a controlled interruption, mobile displayed verified payment and `Activating Pro` while SQL held a `PENDING` activation. **Retry activation** reused the same activation ID and payment, then displayed Pro. [Pending on mobile](evidence/j1-hosted-migration/persisted-pending-mobile.png) · [Recovered on mobile](evidence/j1-hosted-migration/recovered-mobile.png) · [Browser and SQL](evidence/j1-hosted-migration/browser-recovery.json) |
| Build checks | **PASS.** Typecheck, production build, web and UI test suites at 16/16 each, repository validator and Python at 23/23. |
| Human UAT fixtures | **PASS** for readiness. Three upgrade cases and two role cases reuse the verified synthetic account. At the readiness gate, all five were `ACTIVE`, `TIER_BASIC` and had zero SCRs and payments. [Fixture readiness](evidence/j1-hosted-migration/human-fixture-readiness.json) |

## Human UAT · thực hiện lần lượt sau khi duyệt gate

Mở ca đầu tiên trên máy này bằng build đã kiểm chứng với Supabase hosted.

```sh
node /private/tmp/approveflow-j1-hosted-migration.rN1abQTW/browser-standard/human-review.mjs human-happy
```

Chrome mở Customer App tại `127.0.0.1:3337` và điền tài khoản synthetic từ file cục bộ quyền `0600`. Bấm **Sign in**. Đóng Chrome hoặc bấm **Ctrl+C** trước khi mở ca khác. Thêm `--mobile` để kiểm tra ở 390 px.

1. `human-happy` · Kiểm tra Basic và usage. Mở quote, đối chiếu tổng tiền, xác nhận, hoàn tất thanh toán mô phỏng và refresh để kiểm tra Pro.
2. `human-payment` · Chọn **Simulate failed payment**. Kiểm tra Basic, bấm **Retry payment** trên cùng SCR, rồi kiểm tra Pro.
3. `human-activation` · Thanh toán mô phỏng thành công, kiểm tra Basic và lỗi activation. Bấm **Retry activation**, kiểm tra Pro và xác nhận payment count vẫn là một trong bằng chứng.
4. `member`, rồi `guest` · Kiểm tra quyền đọc và hành động billing theo vai trò. Ghi PASS/FAIL từng ca cùng correlation ID nếu có.
