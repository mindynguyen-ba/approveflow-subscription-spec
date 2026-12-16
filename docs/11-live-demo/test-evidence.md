# Task 1 validation evidence — 2026-12-15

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

Task 1 account-level preflight is pending for all three providers. [Provider preflight](deployment-guide.md#task-1-provider-preflight)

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
