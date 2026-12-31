# Implementation traceability

| Story | Runtime status | Verification |
| --- | --- | --- |
| US-01 | API-01 and BR-AUTH-01 expose plan and usage to active agency members. Owners and Billing Admins can manage billing. Guests and other workspaces are denied. | **PASS hosted.** API run `0f5a56be` and Chrome runs `1627c908` and `0889010e` verified role behavior and DEF-01. Desktop and mobile recovered from an injected context error with a fresh GET in the same document. [Hosted regression](../11-live-demo/j1-hosted-migration.md#hosted-regression) |
| US-02 | Basic → Pro quote with a 15-minute expiry, paid-member count and demo Billing totals. | Hosted HTTP and SQL evidence verified quote totals, zero SCRs or payment attempts before confirm, same-tier and overdue blocks, expiry and membership drift. |
| US-03 · AC-UPG-03.2, FR-UPG-07/09, API-03/05/06, UAT-02/03/04 | API-05 persists `PENDING` with verified payment and replays the original processed outcome. Authorized activation recovery reuses a pending attempt or retries a terminal failure under the same SCR. [Physical schema](j1-activation-callback-schema.md) | **PASS local and hosted.** Hosted API/SQL `0f5a56be` and Chrome `1627c908`/`0889010e` verified all three paths, concurrent and historical callback replay, interrupted activation recovery, tenant isolation and persistence. Human UAT-01–04 and demo PO acceptance followed on 17 December. [Hosted evidence](../11-live-demo/j1-hosted-migration.md#hosted-regression) · [Human UAT and acceptance](../11-live-demo/test-evidence.md#human-uat--journey-1--17-december-2026-ict) |
| US-04 | Read-only downgrade impact preview. | No scheduling or cycle-end execution evidence. |
| US-05 | Runtime pending. | UAT-06 NOT RUN. |
| US-06 | Read-only recovery availability view and overdue eligibility guard for upgrade. | Recurring collection, restriction and restoration NOT RUN. |

See [hosted test evidence](../11-live-demo/test-evidence.md#day-1-hosted-backend-integration-and-journey-1), [local sandbox evidence](../11-live-demo/basic-to-pro-verification.md) and the [canonical spec cards](../../spec-cards/README.md).
