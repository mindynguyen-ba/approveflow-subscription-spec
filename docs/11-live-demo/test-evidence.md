# Task 1 validation evidence — 2026-12-15

> **Historical.** Chronological validation log with interim statuses from the implementation period. [Release 1 portfolio status](../../README.md#release-1--live-portfolio)

For current verification see the [Customer App UI review](customer-ui-review.md) and [Basic → Pro runtime evidence](basic-to-pro-verification.md). The examples below record the earlier foundation.

Integrated the foundation into a clean checkout on `feat/live-demo` from `main` at `5a68162c5f379082f53a46da6094ea5b31f7aa82`. Tested with Node v26.5.0, npm 11.17.0, and Python 3.14.4.

| Check | Result |
| --- | --- |
| Patch and repo tree | **PASS** · `git apply --check` before apply, verified all 39 foundation paths and unchanged BA baseline, source manifest, spec cards and PoC |
| Official UI assets | **PASS** · both PNGs match the approved attachments byte-for-byte |
| Full local repository validator | **PASS** · `python3 scripts/validate_repository.py` |
| Baseline validator unit tests | **PASS** · 23/23 |
| Lockfile install | **PASS** · `npm ci` |
| Typecheck | **PASS** · `npm run typecheck` |
| Catalogue unit tests | **PASS** · 12/12 |
| React DOM UI tests | **PASS** · 4/4 |
| Local production build and desktop browser smoke | **PASS** · `npm run build` and `npm start`, with the interactions below |
| Source review | **PASS** · checked SUB-4–SUB-9, 40 AC, role matrix, decisions, API/SQL and scope notes. [Source decisions and discrepancies](../10-implementation/implementation-scope.md#task-1-source-decisions) |
| Supabase hosted project, migration and seed execution | **NOT RUN** · authenticated project access unavailable |
| Vercel project and preview deploy | **NOT RUN** · authenticated project access unavailable |
| Gemini authenticated model call and project quota | **NOT RUN** · authenticated project and key unavailable |
| Runtime RBAC/RLS, lifecycle APIs, SQL-01–08 and UAT-01–09 | **NOT RUN** · subscription runtime pending |

The first npm install attempt failed under sandbox DNS restrictions. The authorized retry passed using the same lockfile.

## Desktop wireframe review

- Ran the production build on localhost and compared Lumi Cosmetics Overview and Strategy & Plan at 1536 × 1024 against the two [official UI mockups](../09-product-design/design-system.md#official-ui-design-baseline).
- Verified workspace/client navigation, strategy cards and timeline, content details opening and closing, and System Explorer spec references. Browser reported no console errors during the reviewed interactions.
- Plans & Usage shows the current Basic plan, presents Basic → Pro as a read-only upgrade preview, and warns that 18 sample projects exceed the Starter cap of 10. Billing stays at workspace level. The preview runs as a fictional Owner, so the role decision is source-verified and runtime RBAC remains untested.
- The wireframe follows the workspace/sidebar and client/tab structure. Visual fidelity is partial. It uses a placeholder client banner, simplified campaign bars and no persistent campaign or strategy right rail. The content detail drawer is implemented.

## Client dashboard review

- Compared the updated Lumi Cosmetics Overview and Strategy & Plan at 1536 × 1024. Overview includes a photographic banner, workspace plan card, project table and campaign details panel. Strategy & Plan includes a dated timeline, campaign table and resources column.
- Checked a narrow viewport with the timeline scrolling within its container. Verified campaign selection, details and Timeline/List switching in the 5/5 UI test run.
- Artwork and avatars were generated for the demo. Campaign, project and workspace actions open existing read-only views. The demo uses Q4 2026 dates across both screens.

## Workspace design review

- Visited Agency Overview, All Content, Approvals, Calendar, all five Client Hub tabs, Plans & Usage and System Explorer in the browser. Verified distinct artwork for Lumi Cosmetics, Maison Living and The Daily, plus the branded missing-page view and return link.
- Reviewed at 1536 × 1024 and checked narrow layouts at a 390 px viewport. Wide tables, boards and the client timeline scroll within their own regions.
- Confirmed the review queue, filters, view switches, content panel keyboard dismissal and downgrade quota message. The production build, typecheck, 12 catalogue tests, 6 UI tests and 23 baseline tests passed.

Task 1 account-level preflight is pending for all three providers. [Provider preflight](deployment-guide.md#historical-task-1-provider-preflight)

## Day 1 overnight verification — 2026-12-16 ICT

Repository validator, Python 23/23, web typecheck, web logic and route-handler tests 16/16, React UI 11/11 and the production build passed. Browser smoke confirmed the sign-in gate, absence of Explorer navigation on Plans & Usage and AP Support draft retention, at 1536 and 390 px. The UI activation regression uses simulated API responses and the webhook tests exercise the route handler before storage. Fresh persistence, RLS, concurrent webhook and SQL evidence remain pending because the shell cannot connect to the local PostgreSQL port. The earlier 47-check run and SQL-01–05 are retained. [Overnight checkpoint and rerun](overnight-progress.md) · [Prior API and SQL evidence](basic-to-pro-verification.md)

## Day 1 Stage 2 resume — 2026-12-16 03:33 ICT

**Local Journey 1 PASS** on `feat/live-demo` at working-tree base `fc4d4b6`. The authorized shell verified the loopback PostgreSQL/Auth targets for disposable project `approveflow-live-demo`. Only local migration `20261216000200` was pending and applied. The complete verifier ran against the fresh production build. [Run 68815627 API and SQL evidence](evidence/basic-to-pro-68815627.json) · [Sanitized runtime logs](evidence/basic-to-pro-68815627-runtime.jsonl)

| Check | Fresh result |
| --- | --- |
| API-01/02/03/05/06 | 54 HTTP checks passed. The evidence includes quote preview without an SCR or payment, role enforcement, quote expiry and signature/amount/currency rejection. |
| Tenant isolation | Foreign-tenant billing context, SCR status and checkout returned 403. Active Agency Member context returned 200 without billing actions. Guest billing context and quote requests returned 403. |
| Duplicate confirmation | Concurrent confirmations returned 201/200 with the same response. A reused key with a different quote returned 409. Replay after activation returned HTTP 200 and the original checkout response. |
| Concurrent webhook and paid activation retry | One callback was accepted and one was deduplicated. Basic remained active after the simulated activation failure. Retry applied Pro with the same paid record and payment attempt count of 1 → 1. |
| PostgreSQL and restart | SQL-01–05 returned zero invalid rows each. Four negative constraints rejected invalid writes. A new app process returned HTTP 200 and `APPLIED` on Pro for all three requests with the same correlation IDs. |
| Regression suite | Repository validator, Python 23/23, typecheck, web 16/16, UI 11/11 and production build passed. |

Correlation IDs are `4cc25c4a-6ac9-40fa-acf5-5ebf25e2025e` for Basic → Pro, `53afadab-4bc7-4c29-bf15-770ced06603d` for payment failure → retry, and `1e3daaf6-468f-46f8-9f32-42adbef4d663` for paid activation failure → retry. Formal browser UAT, SQL-06–08 and hosted providers were outside this rerun. [Updated overnight handoff](overnight-progress.md#stage-2-resume--0335-ict)

## Day 1 Hosted Backend Integration and Journey 1

**PASS · run `666ccfe7` · 16 December 2026, 21:45 ICT.** Supabase demo project `xxqfbbnueaynsgfmbuqj` with the Customer App production build on loopback. [Sanitized preflight](evidence/hosted-j1-preflight.json) · [API and SQL evidence](evidence/hosted-j1-666ccfe7.json) · [Structured runtime logs](evidence/hosted-j1-666ccfe7-runtime.jsonl)

| Check | Result |
| --- | --- |
| Approved hosted database and catalogue | **PASS** · verified TLS and read access through the restricted runtime role. Three plans and 57 entitlements. |
| Isolated Customer App and Auth gateway | **PASS** · publishable-key Auth settings HTTP 200, Plans HTTP 200, unauthenticated billing context HTTP 401. The hosted billing profile was enabled only for the loopback process, which was stopped after verification. |
| Fixture operator login and migration history | **PASS** · a verified TLS login read the three expected ledger versions. An earlier `28P01` attempt failed and that input was removed from temporary storage. |
| Synthetic Auth and workspace fixtures | **PASS** · two confirmed `example.com` identities and six independent workspaces. The SQL baseline recorded six Basic subscriptions, each with zero SCRs and zero payment attempts. |
| Session, roles and tenant isolation · API-01 and BR-AUTH-01 | **PASS** · Auth password sign-in set an `HttpOnly`, `SameSite=Strict` cookie. Owner and Billing Admin access passed, Member could view plan and usage with billing actions disabled, and Guest and foreign-tenant requests returned 403. The foreign Origin command returned 403, and sign-out cleared the cookie. |
| Quote and confirmation · API-02/03, BR-PRICE-01 and SQL-02 | **PASS** · verified quote totals and 15-minute expiry, guest exclusion, and no SCR or payment before confirmation. Expired quotes, membership drift, conflicting requests and changed idempotency payloads were rejected. Concurrent confirmation returned 201 and 200 with the same checkout. |
| Payment callbacks and activation · API-05/06, ST-CR-05–11 | **PASS** · simulated Basic → Pro, failed payment and retry, and paid activation failure and retry. Invalid signatures and mismatched payment data were rejected. A concurrent callback pair returned `ACCEPTED` and `DUPLICATE_CALLBACK`. |
| SQL and persistence · SQL-01–05 | **PASS** · zero violations in all five queries, plus four rejected constraint probes. Re-requested `/plans` and verified Pro in the subsequent cookie-authenticated billing context. After a process restart, all three SCRs returned `APPLIED` on Pro with their original correlation IDs, and Studio Agency context returned Pro. |
| API and log correlation | **PASS** · 61 verifier responses, four restart readbacks and one internal signed sandbox callback matched structured logs. The logs also record the two process-readiness calls. |
| Regression suite | **PASS** · repository validator, Python 23/23, production build, typecheck, web tests 16/16 and UI tests 15/15. |
| Formal browser UAT, SQL-06–08 and Vercel | **NOT RUN**. Refresh was exercised through the rendered route and authenticated API, with persistence independently checked after process restart. |

| Scenario | Persisted payment and activation | Correlation ID |
| --- | --- | --- |
| Basic → Pro | One successful payment and one applied activation. | `48b862e2-cde1-4b22-920a-c0390ebffbb8` |
| Failed payment → retry | Basic stayed active after the first failure. One failed and one successful attempt on the same SCR, followed by applied activation. | `e3b6152a-1427-4da1-80d3-1863305c5c24` |
| Paid activation failure → retry | Basic stayed active after the failed activation. Retrying applied Pro and preserved the original successful payment `c188dd75-c812-46f2-9b38-cd23be099a87`, with `1 → 1` payment attempts. | `7f894d9a-536d-4617-98c2-fabd1e8b5657` |

## Day 1 Formal Browser UAT · Journey 1

Run `f463444a` passed the three browser upgrade scenarios, session persistence, tenant isolation and sampled desktop/mobile layouts. The Plans & Usage Retry control failed after the injected context error. The canonical pending activation attempt gap and callback replay contract remain open. Human UAT and approval are NOT RUN. [Browser UAT report and human checklist](browser-uat-journey-1.md) · [API/SQL results](evidence/browser-j1-f463444a/results.json) · [Runtime logs](evidence/browser-j1-f463444a/runtime.jsonl)

## J1 defect remediation · 17 December 2026 ICT

**DEF-01 PASS.** Chrome desktop and mobile each issued one fresh GET and restored Plans & Usage after a controlled 500 without reloading. Local run `c1f14c67` passed the earlier J1 API/SQL suite and reproduced GAP-01 and GAP-02. Chrome run `741edc56` passed the earlier upgrade scenarios, role controls and refresh. [Defect report and UAT readiness](j1-defect-remediation.md) · [Hosted browser retry](evidence/j1-defect-remediation/browser-retry.json) · [Earlier local API/SQL regression](evidence/j1-defect-remediation/local-results.json) · [Earlier Chrome regression](evidence/j1-defect-remediation/local-browser-results.json)

## Local Migration & Regression Review Gate · 17 December 2026 ICT

| Check | Result |
| --- | --- |
| Additive migration and legacy data | **PASS** on Supabase Docker. Ledger recorded `20261217000100`. Existing row counts and the checksum of 23 pre-existing terminal activations matched. Backfill reconstructed 24 original results and a synthetic legacy pending attempt from its verified payment. [Before/after comparison](evidence/j1-local-migration/migration-results.json) |
| API/SQL `bbdcfaae` · AC-UPG-03.2, API-05, SQL-01–05 | **PASS.** 65 HTTP checks, four restart readbacks and four legacy checks matched structured logs. Concurrent and post-recovery replays returned the original result. A controlled interruption persisted `PENDING` and used the same attempt on recovery without another payment. RBAC, tenant isolation, runtime privileges and all five SQL invariants passed. [API and SQL](evidence/j1-local-migration/api-sql.json) · [Runtime log](evidence/j1-local-migration/api-runtime.jsonl) |
| Chrome `d5cd8a8e` and `38d36d1a` · UAT-01–04 | **PASS.** All three flows at 1536 and 390 px, including loading/error/recovery, role-based UI and refresh. Verified 123 browser-response matches. The controlled interruption showed `PENDING` on mobile and finalized the same activation on UI retry. [First browser run](evidence/j1-local-migration/browser-desktop-mobile.json) · [Browser recovery run](evidence/j1-local-migration/browser-recovery.json) · [Mobile pending](evidence/j1-local-migration/activation-pending-mobile.png) · [Mobile recovery](evidence/j1-local-migration/activation-recovered-mobile.png) |
| Release gate | **NOT RUN** for hosted migration, hosted regression and Human UAT. Five fresh synthetic Basic workspaces are ready on local. [Defect report and Vietnamese UAT checklist](j1-defect-remediation.md) |

## Hosted Migration & Human UAT Readiness Gate · 17 December 2026 ICT

| Check | Result |
| --- | --- |
| Hosted preflight and migration `20261217000100` | **PASS.** Eight receipt outcomes reconciled from audit evidence. The migration preserved row counts and checksums for all 12 previous public tables and backfilled eight callback outcomes. Runtime writes were fenced during the switch, and restricted privileges were verified and restored. [Read-only preflight](evidence/j1-hosted-migration/operator-preflight.json) · [Migration postflight](evidence/j1-hosted-migration/migration-postflight.json) |
| Hosted API/SQL regression `0f5a56be` | **PASS.** The 71 HTTP checks, five restart readbacks, two historical replays and one internal callback matched logs. The three upgrade scenarios, interrupted activation recovery, concurrent callbacks, stable replay, authorization, payment idempotency and SQL-01–05 all passed. [API and SQL](evidence/j1-hosted-migration/api-sql.json) · [Runtime logs](evidence/j1-hosted-migration/api-runtime.jsonl) |
| Hosted Chrome runs `1627c908` and `0889010e` | **PASS.** All three upgrade paths ran at 1536 and 390 px, and 118 browser responses matched logs. DEF-01 recovered after a fresh HTTP 200 in the same document at both widths. Mobile recovered a persisted `PENDING` activation using the same attempt and the same successful payment. [Browser evidence](evidence/j1-hosted-migration/browser-standard.json) · [Browser and SQL recovery](evidence/j1-hosted-migration/browser-recovery.json) · [Pending](evidence/j1-hosted-migration/persisted-pending-mobile.png) · [Recovered](evidence/j1-hosted-migration/recovered-mobile.png) |
| Human UAT readiness | **PASS.** At the readiness gate, five reserved synthetic Basic fixtures had zero SCRs and payments. [Fixture readiness](evidence/j1-hosted-migration/human-fixture-readiness.json) · [Vietnamese checklist and launcher](j1-hosted-migration.md) |

## Human UAT · Journey 1 · 17 December 2026 ICT

**PASS.** The reviewer completed the manual Journey 1 checks in Chrome against hosted Supabase with synthetic accounts and simulated payments, then confirmed the result in the UAT conversation. [Manual checklist](browser-uat-journey-1.md#human-uat-checklist)

| Case | Result and evidence |
| --- | --- |
| UAT-01 · Plans & usage and roles | **PASS.** The reviewer saw Basic and usage. Member could read both with upgrade and downgrade controls hidden. Guest saw the billing restriction screen. |
| UAT-02 · Basic → Pro | **PASS.** The reviewer saw the upgrade complete and confirmed that Pro stayed active after reload. The Supabase screenshot showed an `APPLIED` activation for the happy path. |
| UAT-03 · Failed payment and retry | **PASS.** Basic remained active after payment failed. Read-only SQL confirmed one SCR, payment attempts `FAILED` then `SUCCESSFUL`, and final state `APPLIED`. Correlation ID `7043ab17-0bc9-4e05-a0ff-9bbb20c3f8e4`. |
| UAT-04 · Paid activation failure and retry | **PASS.** Payment was confirmed while Basic stayed active after activation failed. Retry activated Pro. Read-only SQL confirmed activation attempts `FAILED` then `APPLIED`, with one `SUCCESSFUL` payment in total. Correlation ID `300c0792-529f-4355-a367-521b382e859f`. |
| Billing sign-out and mobile layout | **PASS.** The sign-in screen persisted after reload. The reviewer confirmed that Basic, usage and plan cards were readable by vertical scrolling at 390 px. |

**Deferred UX feedback.** The reviewer noted that the demo workspace navigation and sample client names remain visible when billing requires sign-in. The reviewer will provide UI/UX requirements separately. [Prior browser observation](browser-uat-journey-1.md#review-of-hosted-run-666ccfe7)

### Product Owner decision · 17 December 2026 ICT

**APPROVED for the demo environment.** The project owner confirmed acceptance of Journey 1 under the current baseline based on Human UAT-01–04 passing. The decision covers the local Customer App connected to hosted Supabase with synthetic data and simulated payments. The source is the Product Owner's confirmation in the UAT conversation.

**Vercel deployment and Production Release are on hold** at the Product Owner's direction. UI/UX changes await separate requirements.

## Journey 1 · System Explorer

These checks record the verified historical Explorer implementation. The Product Owner selected Grafana OSS local for future observability. [Impact assessment and Grafana acceptance criteria](../10-implementation/j1-observability-impact-assessment.md)

| Check | Result |
| --- | --- |
| Hosted source data | **PASS.** Read-only Supabase Table Editor checks on `subscription_event` showed four events for UAT-02, six for UAT-03 and five for UAT-04. UAT-03 includes `PAYMENT_FAILED → PAYMENT_PENDING` on retry. UAT-04 includes `ACTIVATION_FAILED → APPLIED` after the failed activation. [Hosted event table](https://supabase.com/dashboard/project/xxqfbbnueaynsgfmbuqj/editor/17875?schema=public) |
| Explorer operator access and data scope | **PASS** in local automated checks. A customer cookie cannot read Explorer data, a different origin cannot submit sign-in, an unauthorized workspace is rejected, and sign-out revokes the session. Query tests checked workspace binding and a read-only transaction. |
| Explorer browser behavior | **PASS** in Chrome using controlled test responses. Verified sign-in, five-second refresh, ICT time, event filtering, an empty workspace, Requirements, sign-out and viewport checks at 1440 and 390 px. |
| Explorer → hosted Supabase · UAT-02 | **PASS.** All four events matched the hosted Table Editor by event type, order, previous and new states, and timestamp to the displayed ICT second. Correlation `388b142e-c0cb-45a3-90b8-54b88fe8dae2`, change request `c998ec18-3e98-4797-be63-7e1c8ab29d58`. After the quote, the request moved through `PAYMENT_PENDING → ACTIVATION_PENDING → APPLIED` and completed at 17:16:30 ICT on 17 December 2026. [Filtered Supabase trace](https://supabase.com/dashboard/project/xxqfbbnueaynsgfmbuqj/editor/17875?schema=public&filter=correlation_id%3Aeq%3A388b142e-c0cb-45a3-90b8-54b88fe8dae2) |
| Explorer → hosted Supabase · UAT-03 | **PASS.** All six events matched the hosted Table Editor by event type, order, previous and new states, and timestamp to the displayed ICT second. Correlation `7043ab17-0bc9-4e05-a0ff-9bbb20c3f8e4`, change request `56f4da91-2c30-4b19-ac31-38df6be6b8ce`. After the quote, the same request moved through `PAYMENT_PENDING → PAYMENT_FAILED → PAYMENT_PENDING → ACTIVATION_PENDING → APPLIED` and completed at 19:32:13 ICT on 17 December 2026. [Filtered Supabase trace](https://supabase.com/dashboard/project/xxqfbbnueaynsgfmbuqj/editor/17875?schema=public&filter=correlation_id%3Aeq%3A7043ab17-0bc9-4e05-a0ff-9bbb20c3f8e4) |
| Explorer → hosted Supabase · UAT-04 | **PASS.** The operator signed in locally and Explorer displayed all five persisted events for correlation `300c0792-529f-4355-a367-521b382e859f` and change request `c47cce8b-3001-4944-a6a1-9e46084fa46a`. The final three transitions were `PAYMENT_PENDING → ACTIVATION_PENDING → ACTIVATION_FAILED → APPLIED`, with `APPLIED` displayed at 19:44:18 ICT on 17 December 2026. The five events matched the hosted Table Editor. [Local launch](j1-system-explorer.md#6-dependencies) |
