# ApproveFlow Customer App UI review

16 December 2026 ICT · `feat/live-demo` · working tree based on `fc4d4b6`

## UI review follow-up

- The ApproveFlow logo opens Workspace settings, Plans & Usage and the current Studio Agency workspace. The data model isolates workspace subscriptions. Workspace creation and switching have no customer-facing requirements in this demo.
- Workspace settings supports adding, assigning demo permissions and removing fictional guest approvers. The client Projects and Content surfaces support create, edit and delete in the right-side detail page. Strategy Document supports editing its goal, audience, key message and content pillars. These edits live in the review browser.
- Workspace Files and the Files tabs on project and content detail pages accept, list and download documents using local browser storage. Deleting a project or content item preserves its files in workspace Files. The browser automation opened the file picker but timed out before verifying a saved file.
- Upgrade confirmation opens the separate sandbox checkout. Bank transfer, MoMo and card are selectable and call the existing sandbox API. The three methods use the same simulated provider and verified callback flow.
- Typecheck, 15 UI tests, 16 web tests, 23 repository tests and production build passed. Fresh Journey 1 run `52a2090f` passed 55 HTTP checks and SQL-01–05. Browser checkout verified white confirm text on the dark button and a lighter background on hover.

Reviewed the [approved handoff](../09-product-design/ApproveFlow%20-%20Final%20UI%20Design%20and%20Codex%20Handoff/README%20-%20START%20HERE.md), including all 62 Customer App boards and both Support previews. The two original client mockups anchor the Overview and Strategy layouts. Client counts now come from the samples shown in those screens. This review records the Customer App baseline before the [Basic → Pro runtime pass](basic-to-pro-verification.md). The approved scope now uses API and persisted events for technical evidence.

## Run locally

See the [Basic → Pro runbook](basic-to-pro-verification.md) for the active Customer App and local Supabase setup.

## Routes and behavior

| Application | Route | What to verify |
| --- | --- | --- |
| Customer | `/` | Home, client cards, review queue, upcoming deadlines and sample workspace plan. |
| Customer | `/content` | Table, board, calendar, combined client/campaign/project/format/status filters, reset, empty results and detail tabs. |
| Customer | `/approvals` | Sidebar and bell open the same queue. Read-only details for in-review and changes-requested items. |
| Customer | `/calendar` | Month and Agenda share dated records and filters. Previous and next month respect the sample date range. |
| Customer | `/clients/lumi` and equivalent `maison`, `daily` paths | Overview, fictional brand artwork, campaign rail and client navigation. |
| Customer | `/clients/<client>/strategy` | Campaign Timeline/List and Strategy Document with contextual campaign links. |
| Customer | `/clients/<client>/campaigns`, `/clients/<client>/projects`, `/clients/<client>/content` | Client-scoped campaigns, project table/cards and linked content, with contextual details. |
| Customer | `/plans` | Canonical tier prices and 19 entitlements, with clearly labeled fictional Basic-plan usage. |
| Customer | `/plans/review/pro`, `/plans/review/starter`, `/plans/recovery` | Upgrade quote unavailable, read-only sample downgrade impact, and recovery status unavailable. |

Workspace search opens clients, project context and content details. AP Support uses a single workspace layout. While open it docks at widths of 1024 px and up and becomes a focus-managed, full-screen dialog below that width. Drafts and conversations are in memory within the fictional workspace session. The endpoint currently returns 503 without reading or storing the conversation.

## Reproduce the visual checks

1. At 1536 × 1024, open [Lumi Overview](http://127.0.0.1:3000/clients/lumi) and [Strategy & Plan](http://127.0.0.1:3000/clients/lumi/strategy). Compare the banner, tabs, campaign rail and strategy timeline to boards 7–8. Toggle List and open Strategy Document. Select a campaign and close its contextual detail.
2. Open [All Content](http://127.0.0.1:3000/content). Switch to Board, open Filters, and apply Lumi Cosmetics and Reel. Open Holiday collection teaser and select Brief. At 1536 px the workspace and details occupy separate columns.
3. At 1280 px, open AP Support from Strategy & Plan. Choose a suggested question and go to Plans & Usage. Verify the open panel and draft persist. Send and retry to see the unavailable response. Browser Back preserves the transcript. Escape restores the page width and launcher focus.
4. At 390 px, open a Calendar event from Agenda, then AP Support. Shift+Tab from Close wraps to the composer, the background is inert, and Escape restores the launcher while keeping the event details open.

## UI baseline verification results

| Check | Result |
| --- | --- |
| Clean baseline preflight | PASS · repository validator and 23 existing Python tests before installs |
| Final baseline and compatibility checks | PASS · repository validator and 24 Python tests |
| Clean dependency installation | PASS · Customer App npm lockfile install using the available package cache |
| Customer App | PASS · typecheck, 12 catalogue tests, 9 UI tests and production build |
| Lint | NOT RUN · Customer App defines no lint script |
| Customer browser | PASS · 13 representative routes at each of 1536, 1280 and 390 px. No document-level horizontal overflow or customer-facing story IDs, request codes or Explorer links in the checked routes. Interaction and rendered-layout checks reproduced above. |
| Billing, processor, Supabase, operator/customer authorization and model execution | NOT RUN · only disconnected service paths and fictional read-only data are available |
| Runtime SQL-01–08, UAT-01–09 and all 39 subscription states | NOT RUN · require the shared backend and connected demo adapters |

## Baseline limitations before runtime implementation

- **US-01–03, Day 1 priority.** Connect workspace auth, tenant-scoped subscription and usage, and server eligibility. Implement the authoritative quote and expiry, test checkout, verified callback, idempotent payment and activation retry. Basic → Pro happy and failure outcomes need actual execution before evidence is recorded. [Upgrade spec](../../spec-cards/US-03-confirm-pay-activate.md)
- **US-04–05.** Connect authoritative usage and cycle boundaries, schedule and cancel via server commands, and prove execution revalidation, soft enforcement and data retention. The preview shows sample impact only. [Downgrade spec](../../spec-cards/US-04-schedule-execute-downgrade.md)
- **US-06.** Connect verified recurring invoices, hosted reference update, payment retry, 720-hour expiry, restrictions and access restoration. [Recovery spec](../../spec-cards/US-06-payment-failure-recovery.md)
- **Workspace data and UI states.** Agency pages currently use bundled fixtures. Remote content/search loading and error states, live entitlement and RBAC enforcement, and activity require authorized providers. Account/workspace switching is absent in the single-persona preview. The authenticated shell must key Support to the resolved session and workspace when switching exists. [State checklist](../04-specifications/ui-state-specs.md)
- **AP Support.** The panel path exercises pending and retryable unavailable. Grounded answers, authorized context and help links need the separately scoped model integration. Conversation state is local to the mounted preview session.
