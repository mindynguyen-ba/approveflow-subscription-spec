# Task 1 validation evidence — 2026-12-15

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
