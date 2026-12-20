# Browser UAT Review Gate · Journey 1

> **Historical.** Browser observations and defect findings from an earlier test run. [Release 1 portfolio status](../../README.md#release-1--live-portfolio)

16 December 2026 ICT · ApproveFlow Demo Free tier · hosted Supabase Auth and PostgreSQL · isolated Customer App on loopback.

17 December follow-up: DEF-01 passed remediation regression on desktop and mobile. This report preserves the original Browser UAT observations. [Current defect closure and human UAT readiness](j1-defect-remediation.md)

The later Human UAT and demo PO acceptance are recorded in the [Journey 1 acceptance evidence](test-evidence.md#human-uat--journey-1--17-december-2026-ict). See the [Day 3 release checklist](day-3-pre-release.md) for the current release state.

**Browser UAT Review Gate: open.** Run `f463444a` passed the three Journey 1 scenarios exercised in Chrome and reproduced a Plans & Usage retry defect. Human UAT and Product Owner approval are **NOT RUN**. The browser ran the approved Customer App on loopback against hosted Auth and PostgreSQL, with simulated payments. [Run results](evidence/browser-j1-f463444a/results.json) · [Structured runtime logs](evidence/browser-j1-f463444a/runtime.jsonl) · [UAT baseline](../06-validation-and-uat/uat-specification.md#1-journey-1--self-service-upgrade-uat-01uat-04)

## Review of hosted run `666ccfe7`

Reconciled 61 API responses and four restart readbacks with the structured logs. SQL-01–05 returned zero violations. The three persisted paths recorded one successful attempt, one failed plus one successful attempt, and one successful attempt reused after failed activation. The earlier run verifies the backend and the HTTP session flow. Browser acceptance is tracked below. [API and SQL evidence](evidence/hosted-j1-666ccfe7.json) · [Runtime logs](evidence/hosted-j1-666ccfe7-runtime.jsonl)

| Open item | Finding and scope for UAT |
| --- | --- |
| `AC-UPG-03.2`, `FR-UPG-09` | **Contract FAIL.** The backend commits `ACTIVATION_PENDING` on the SCR after verified payment. The activation table supports only `APPLIED` and `FAILED` and records no separate pending activation attempt. Browser polling can observe the pending SCR independently. [US-03](../../spec-cards/US-03-confirm-pay-activate.md#7-acceptance-criteria--uat-checklist) · [Runtime schema](../../supabase/migrations/20261216000100_upgrade_runtime.sql#L95) |
| `BR-UPG-01`, `DT-UPG-02`, `ST-CR-09` | **Source discrepancy.** The rules table uses `ACTIVATION_PENDING` for a failed activation. The state model, `FR-UPG-10`, and `UAT-04` use `ACTIVATION_FAILED`. The browser case follows `UAT-04`. [Business rules](../03-process-and-states/business-rules.md) · [State transitions](../03-process-and-states/state-transition-models.md) |
| `API-05`, `FR-UPG-07` | **Replay contract open.** Run `666ccfe7` proved single payment and single activation. The handler returns the current SCR state on a duplicate and can resume pending activation. The contract asks for the original processing result. [API contracts](../05-data-and-integration/api-contracts.md#2-error-mapping) · [Handler](../../apps/web/src/lib/server/billing/upgrades.ts#L780) |
| `EX-INT-01`, `API-01` | **Browser FAIL.** After a controlled `API-01` failure the error panel appeared, but clicking **Retry** sent no new request. The click event reached `fetch` as a non-`AbortSignal` value. Manual reload restored the live Member context. A separate non-injected Member context call also returned HTTP 500 once. Its cause remains unconfirmed. [Retry screenshot](evidence/browser-j1-f463444a/context-retry-fail-mobile.png) · [Browser evidence](evidence/browser-j1-f463444a/results.json) · [Click binding](../../apps/web/src/components/workspace/SubscriptionPages.tsx#L128) · [Refresh handler](../../apps/web/src/components/workspace/Workspace.tsx#L94) |
| `CON-PLAT-01`, `UAT-01`, `UAT-05` | Mobile checks are supplemental responsive evidence under the desktop-first scope. J1 covers downgrade discovery and preview. Scheduling belongs to J2. [Scope](../01-business-context/scope-and-metrics.md) · [US-01](../../spec-cards/US-01-view-plans.md) |
| Runtime trust boundary | Tenant isolation depends on the API's membership checks because the restricted server role has cross-workspace table policies. Session sign-out clears the browser cookie. Server-side revocation of a held bearer token has no acceptance evidence in this run. Keep the simulation on a private loopback process. [RLS policy](../../supabase/migrations/20261216000100_upgrade_runtime.sql#L154) · [Session implementation](../../apps/web/src/lib/server/billing/infrastructure.ts#L146) |
| Signed-out demo shell | The desktop sign-in screen still displays the fixed `Demo owner` persona and clearly labeled sample plan usage in the surrounding shell. Verify user permissions from the billing panel and API. The signed-out request returned no live billing context. [Desktop evidence](evidence/browser-j1-unauthorized-desktop.png) · [API evidence](evidence/browser-j1-unauthenticated.json) |

## Automated Chrome results

Chrome `159.0.8154.59`. The temporary browser harness mapped the fixed Studio Agency context URL to fresh synthetic workspaces. Actual API handlers, Auth, payment simulation and writes ran against the approved hosted project. Browser routing supplied only workspace selection, controlled service failures and the test clock. The first automation pass lost the confirm response body during checkout navigation. The resumed pass verified the persisted `PAYMENT_PENDING` rows and continued the same three SCRs through the UI. [Initial and resumed results](evidence/browser-j1-f463444a/results.json)

| BA mapping | Scenario | Result and evidence |
| --- | --- | --- |
| `US-01`, `BR-AUTH-01` | Missing session on desktop and mobile | **PASS.** `/plans` rendered the sign-in gate, the live API returned `401 AUTH_SESSION_REQUIRED`, and document width matched viewport width at 1536 and 390 px. [API and matched logs](evidence/browser-j1-unauthenticated.json) · [Desktop](evidence/browser-j1-unauthorized-desktop.png) · [Mobile](evidence/browser-j1-unauthorized-mobile.png) |
| `UAT-01`, `US-01`, `AC-PLAN-01.1–01.6` | Billing Admin Basic plan, usage and actions | **PASS.** Verified 18/50 projects, 21/50 GB, two billable members, Current Basic, Review upgrade and the Starter downgrade preview. [Basic desktop](evidence/browser-j1-f463444a/basic-desktop.png) |
| `BR-AUTH-01`, `NFR-SEC-01`, `API-01/02` | Member, Guest, foreign tenant and sign-out | **PASS.** Member could read the plan with billing actions hidden and a direct quote was rejected with 403. Guest and foreign tenant received 403. Browser sign-out cleared the session cookie and context returned 401. [Member](evidence/browser-j1-f463444a/member-mobile.png) · [Guest](evidence/browser-j1-f463444a/guest-restricted-desktop.png) |
| `EX-INT-01`, `API-01/02` | Loading, service error and retry | **FAIL for context Retry.** The loading and error states rendered, and the failed context hid usage. The in-panel Retry sent no request. The independent quote outage displayed its error, blocked confirm and recovered after **Retry quote**. [Loading](evidence/browser-j1-f463444a/context-loading-mobile.png) · [Context Retry](evidence/browser-j1-f463444a/context-retry-fail-mobile.png) · [Quote error](evidence/browser-j1-f463444a/quote-error-desktop.png) |
| `UAT-02`, `US-02/03`, `AC-UPG-02.1–02.6`, `AC-UPG-03.3`, `03.5` | Quote, confirm, payment, activation and refresh | **PASS for the browser workflow.** UI total matched the last accepted quote and checkout amount. Synthetic elapsed time expired the quote and required a new verified quote. Double-clicking Confirm created one SCR and one pending attempt. One successful payment applied Pro, which persisted after browser reload with the same session. Signed duplicate callback coverage comes from run `666ccfe7`. [Quote](evidence/browser-j1-f463444a/quote-desktop.png) · [Expired](evidence/browser-j1-f463444a/quote-expired-desktop.png) · [Pro after reload](evidence/browser-j1-f463444a/pro-after-refresh-desktop.png) |
| `UAT-03`, `US-03`, `AC-UPG-03.1`, `03.5–03.6` | Failed payment and retry on the same SCR | **PASS.** Browser showed Basic and `PAYMENT_FAILED`. Retry returned the same SCR in `PAYMENT_PENDING` with a new attempt. The first attempt remained failed, the second succeeded, and Pro became active. [Payment failed at 390 px](evidence/browser-j1-f463444a/payment-failure-mobile.png) · [Retry applied](evidence/browser-j1-f463444a/payment-retry-success-mobile.png) |
| `UAT-04`, `US-03`, `AC-UPG-03.3–03.6` | Paid activation pending, failure and retry | **PASS for the browser workflow.** Real polling and the UI showed Basic during `ACTIVATION_PENDING`. After failure the screen offered activation retry with no payment action. Retry applied Pro and retained the same sole successful payment row. `AC-UPG-03.2` remains a separate contract failure for the missing pending attempt. [Pending](evidence/browser-j1-f463444a/activation-pending-desktop.png) · [Failed](evidence/browser-j1-f463444a/activation-failed-desktop.png) · [Retry applied](evidence/browser-j1-f463444a/activation-retry-success-desktop.png) |
| Supplemental responsive check | Desktop at 1536 px and mobile at 390 px | **PASS** for sampled Chrome viewports. Plans, quote, sandbox checkout and payment example screens fit document width. [Quote at 390 px](evidence/browser-j1-f463444a/quote-mobile.png) · [Checkout at 390 px](evidence/browser-j1-f463444a/sandbox-mobile.png) |

75 distinct browser responses matched backend log status and correlation where present. SQL-01–05 returned zero violations, the prior Studio Agency subscription remained Pro, and `anon` and `authenticated` had zero write grants across the public tables. [SQL snapshots](evidence/browser-j1-f463444a/results.json) · [Logs](evidence/browser-j1-f463444a/runtime.jsonl)

| Browser case | Payment attempts | Correlation ID |
| --- | --- | --- |
| Happy path | 1 successful | `20bb5472-6918-4ed0-ba5d-791d73d8a1b1` |
| Payment failure and retry | 1 failed, then 1 successful | `70a8ef9e-e477-4b75-b98b-280bf7d8377b` |
| Paid activation failure and retry | Same 1 successful attempt before and after | `90c6f9b2-05bf-4a5d-a864-923b994ad53d` |

## Human UAT checklist

**Status: NOT RUN.** A reviewer records separate results and signs off. The test launch process supplies only synthetic credentials from an owner-only local file. The approved app uses a fixed Studio Agency slug. The browser harness routes only the context request to the selected fresh fixture and leaves the product files and existing Studio Agency data intact.

| Case | Reviewer action and expected outcome |
| --- | --- |
| `UAT-01` | As Billing Admin, open **Plans & usage** on Basic. Check 18/50 projects, 21/50 GB and current-plan/upgrade/downgrade preview actions. In a separate Member and Guest session, verify hidden or denied billing actions. |
| `UAT-02` | Review Pro, compare quote items and TTL, confirm once, choose a sandbox method and complete payment. Check **Upgrade complete**, Pro entitlements and Pro after refresh. |
| `UAT-03` | Use **Simulate failed payment**. Check that Basic stays active. Choose **Retry payment**, complete the new sandbox attempt and verify Pro on the same request. |
| `UAT-04` | Complete sandbox payment on the forced-failure fixture. Check verified payment and Basic, then use **Retry activation**. Confirm Pro and one successful payment attempt in the linked SQL evidence. |
| Session and layout | Repeat reload and sign-out checks. Review desktop and 390 px layouts. Use the automated fault-injection record for loading and error states. |

**Đăng nhập synthetic sau khi bắt đầu human UAT.** Ba fixture `human-happy`, `human-payment`, `human-activation` đã được xác minh đều ở Basic `ACTIVE` và có 0 SCR. Trên máy kiểm thử, chạy một ca trong Terminal. Ví dụ cho happy path:

```sh
node /private/tmp/approveflow-browser-uat.s8GleqkA/human-review.mjs human-happy
```

Launcher mở Chrome riêng tại `127.0.0.1:3330` và điền tài khoản Billing Admin synthetic từ file riêng trên máy. Bấm **Sign in** rồi đi theo checklist. Đổi tên ca thành `human-payment` hoặc `human-activation` khi tới ca tương ứng. Dùng `member`, `guest` hoặc `unauthenticated` để kiểm tra quyền. Thêm `--mobile` để dùng viewport 390 px. Nhấn **Ctrl+C** khi xong một ca để dừng app, rồi mở ca tiếp theo. Chỉ ghi kết quả và correlation ID. Giữ email và mật khẩu ngoài bằng chứng chia sẻ.
