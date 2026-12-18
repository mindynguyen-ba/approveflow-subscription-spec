# ApproveFlow — Split App Design Handoff (Approved UI Design Baseline)

> **System Explorer superseded · PO decision, 17 December 2026 ICT.** The standalone operator app, its Requirements Explorer and its AI Activity proposal are historical design references. The approved Customer App sections still apply. The current direction is Grafana OSS local. [Impact assessment and review gate](../../10-implementation/j1-observability-impact-assessment.md)

**Status:** UI design LOCKED by user on 2026-12-16 (ICT). The approved baseline separates Customer App and System Explorer and includes AP Support as a global bottom-right headset launcher and right-side panel. This is approval of the visual design and described UI interactions, not a code change, implementation/test result, or authorization to expand business scope.  
**Supersedes:** the previous "ApproveFlow - Complete UI Design Review.pdf" and "ApproveFlow - UI Interaction Handoff.md". Do not implement their embedded variant-card galleries or combined Explorer navigation.  
**Existing repository:** `mindynguyen-ba/approveflow-subscription-spec`; preserve active `feat/live-demo` working tree and BA baseline. The design is grounded in the earlier observed commit fc4d4b6; inspect actual current local HEAD before editing.

## 1. Design decision: two separate frontend applications

The Customer App is exclusively for agency users. System Explorer is a separately accessible, operator/reviewer-facing application. Keep both in **one repo**, using the same authoritative backend and Supabase demo database. Do not make a second subscription engine or duplicate business data.

| Application | Local URL (proposed) | Frontend location | Audience |
|---|---|---|---|
| Customer App | http://127.0.0.1:3000 | `apps/web/` (existing) | Workspace owner, authorized billing admin, agency members as allowed by the BA role matrix |
| System Explorer | http://127.0.0.1:3001 | `apps/explorer/` (new sibling frontend) | Authorized operators/reviewers only |

```text
approveflow-subscription-spec/
├── docs/01–08/                # unchanged BA baseline
├── docs/09-product-design/    # customer UI, shared design rules, explorer design
├── docs/10-implementation/    # update technical architecture to separate apps
├── docs/11-live-demo/         # independent local/deployed URLs and evidence
├── apps/
│   ├── web/                  # existing customer UI, port 3000
│   │   ├── src/app/
│   │   ├── src/components/workspace/
│   │   └── src/app/api/      # existing/planned authoritative service boundary
│   └── explorer/             # proposed separate Next.js frontend, port 3001
│       ├── src/app/
│       ├── src/components/explorer/
│       ├── src/lib/server/
│       └── .env.example
├── supabase/                  # one demo database, migrations, RLS
└── spec-cards/                # unchanged
```

- Preserve existing Customer App and move/refactor the existing Explorer view into the new sibling app when implementing; remove Explorer from the customer shell/sidebar and any customer-facing route/link.
- Run both local dev servers independently. Configure the explorer dev port as 3001; retain existing 3000. Use one shared backend/service boundary. An authenticated, read-only Explorer adapter may call authorized backend read endpoints; browser clients must never receive service-role credentials or raw secrets.
- Link the applications via the **underlying business workflow and actual persisted events** (workspace, SCR/payment/activation, correlation ID). A transaction on the Customer App should later appear in System Explorer when its event records are persisted. Select real runs only. A correlation ID is not authorization.
- The Explorer has an **Open customer app** link using a configured allowed origin (proposed `NEXT_PUBLIC_CUSTOMER_APP_URL`); optionally link a relevant customer location only when that route and authorization exist. The portfolio README/demo launch instructions can link both applications. Do not expose an Explorer link to ordinary customer users. Do not use query-string secrets or rely on localhost port separation for authorization (cookies are not isolated by port alone). Validate server-managed operator permission, tenant scope and protected read access; use controlled cross-origin policy or a server-side relay.
- Deployment later: two separately configured frontend projects/URLs may share one demo Supabase/backend; restrict the explorer to authorized access. Do not deploy in this design task.
- **AP Support is the user-facing AI chatbot in Customer App (port 3000)**, available through a fixed circular floating action button at the bottom-right corner of the Customer App viewport. It displays the customer-service headset with microphone only (no visible text in its resting state). Remove the previous topbar Support button; use a clear accessible name and tooltip: AP Support. Use the same headset mark in the chat header and assistant message identity, in warm neutral #786659; do not use the AI sparkle symbol for this feature. The ApproveFlow product logo remains unchanged. It is not System Explorer. For the live-demo baseline, implement contextual, read-only product support only within the approved AI milestone grounded in approved help/product information and authorized workspace facts. Do not expose technical requirements, events, private data, internal prompts, or diagnostics to customers. No authority to confirm payments, mutate subscriptions, grant access, approve content, or bypass existing user confirmation. The existing AI feature scope and canonical business rules must be inspected before implementation.
- Explorer is an operator-only observation tool, not a second AP Support chat. Its fourth board proposes an optional **AI activity** metadata view (request outcome, latency, correlation/request ID if actually available), not a new AI service or raw conversation viewer. Do not implement telemetry or expand Day 1 scope solely because that board exists; omit the fourth tab until a telemetry scope is approved and authorized data exists.

## 2. What to implement from the visual PDFs

**Customer app:** `ApproveFlow - Customer App UI Baseline.pdf` (62 review boards).  
**Explorer:** `ApproveFlow - System Explorer UI.pdf` (3 core review boards + 1 optional AI activity board).

**Important rule for Codex:** Each board is a full visual specimen of ONE screen at ONE state, not a new independent route for every page. A state variant must replace the relevant section or screen when its actual runtime condition holds. Do NOT render a variant gallery, state selector, US ID, state ID, test control, system rule, confirmation boundary, event log or developer note in the Customer App. The header/footer outside the design frame are review labels, not app UI. The two pre-approved reference boards are unchanged and are visual guidance; example metrics/labels in those screenshots are not authoritative requirements. Use actual scoped fields, role visibility and live data when available. The AP Support launcher is required on all supported first-party customer workspace pages after approval, including the two preserved reference-board layouts (pages 7–8 are unchanged original references); it is not part of external hosted checkout or the sandbox payment confirmation view. Hide it while a blocking dialog or the support panel is open.

### Customer screen inventory

| PDF page | Screen / state | Existing component or intended boundary |
|---|---|---|
| 1 | Agency overview | AgencyHome.tsx |
| 2–3 | All content — table, board | WorkspaceContent.tsx |
| 4 | Approvals queue and detail | WorkspaceContent.tsx |
| 5–6 | Calendar — month, agenda | WorkspaceContent.tsx; month layout proposal |
| 7–8 | Approved Client Overview and Strategy & Plan references | ClientDashboard.tsx |
| 9 | Strategy document | ClientDashboard.tsx |
| 10–12 | Campaigns, Projects, Client Content + drawers | ClientDashboard.tsx + WorkspaceContent.tsx |
| 13 | Global search overlay | Workspace.tsx / workspace search |
| 14 | Filter menu | WorkspaceContent.tsx |
| 15–17 | Content empty, loading and error | same Content collection, conditional state |
| 18 | Contextual Timeline entitlement warning | client view; same entitlement gate |
| 19–22 | Plans & usage | SubscriptionPages.tsx; conditional state, backed by runtime later |
| 23–27 | Upgrade preview | SubscriptionPages.tsx; conditional state, backed by runtime later |
| 28 | Test processor checkout | Explicit demo-only payment adapter; no raw card details |
| 29–33 | Upgrade status | SubscriptionPages.tsx; conditional state, backed by runtime later |
| 34–38 | Downgrade impact review | SubscriptionPages.tsx; conditional state, backed by runtime later |
| 39–43 | Scheduled plan change (same Plans page) | SubscriptionPages.tsx; conditional state, backed by runtime later |
| 44–46 | Payment recovery overview | SubscriptionPages.tsx; conditional state, backed by runtime later |
| 47–51 | External processor-hosted method update (sandbox) | SubscriptionPages.tsx; conditional state, backed by runtime later |
| 52–54 | Retry payment outcome | SubscriptionPages.tsx; conditional state, backed by runtime later |
| 55–58 | Workspace restriction / restoration | SubscriptionPages.tsx; conditional state, backed by runtime later |
| 59–62 | AP Support — welcome, conversation, response loading, response error | Customer App contextual chat panel; one component, conditional response states. Illustrative answer, not a generated runtime answer. |

### Explorer screen inventory (different localhost)

| PDF page | Screen | Expected behavior |
|---|---|---|
| 1 | System Flow | Show selected journey's canonical flow and detail; distinguish expected flow from actual execution |
| 2 | Runtime Events | Read actual events; filter by authorized workspace, journey/run, correlation ID; details read-only; honest empty/not-connected state |
| 3 | Requirements | Story/spec/business rule/AC/SQL/UAT references; evidence only when actually executed |
| 4 | AI activity (optional proposal) | Authorized read-only request metadata only if real telemetry exists and scope approved; no second chat, raw chat history or model credentials |

Use the Explorer-specific sidebar and header. No Customer App plan card, customer navigation, B2B content management or customer-facing AP Support chat inside Explorer.

## 3. Shared UI contract and boundaries


- **Visual tokens:** canvas #FDFCFB, panel #FFFDFC, sidebar #F4F1ED, secondary #F8F5F2, line #EAE6E2, ink #171719, muted #656269, primary #252222 and focus/accent #655588. Status pairs use mint/green, amber/gold, blush/clay and gray; always add textual status. Keep original warm editorial look, not a Notion copy.
- Desktop layout: approx. 235 px fixed sidebar, 57 px topbar (current implementation may be close rather than exact), 24 px main gutter, 16 px section/card spacing, 8–10 px radius. Right rails ~320 px; narrower widths collapse rails into drawer or stack. Avoid horizontal body overflow; tables and board columns may scroll inside their container.
- Typography: system sans-serif / Inter, compact but readable; page title ~27–30 px, section ~15–16 px, body 13–14 px, secondary metadata 11–12 px.
- One consistent Customer App shell and shared component library: Action, StatusPill, Quota, PageHeader, PanelHeading, Portrait, DetailPanel, table, board, date schedule, tabs, filter controls, modal, notice and skeleton. Reuse actual local artwork in `apps/web/public/client-dashboard/`: skincare, holiday, maison, daily, people. Different client backgrounds and content context must match real fixture association.
- Owner profile and plan badge are workspace identity; don't switch current subscription when changing client. Plan is workspace-level, not per-client. Plan cards use VND per active paid member/month, excludes VAT, guest approvers non-billable. Price, actual usage and all 19 entitlement rows must come from the canonical catalogue/runtime source, not hardcoded from visual design.
- Every supported action: normal, hover, visible keyboard focus, disabled with reason where meaningful, and loading where asynchronous. Keep `aria-label`, roles, active navigation and keyboard focus handling. Close drawer/dialog via visible X or Escape; restore focus to opener. Prevent double submit; keep selection/filter/view when closing details. Never represent async success before receiving server confirmation.

## 4. Navigation and interaction behavior

| Trigger | Expected behavior | Implementation boundary |
|---|---|---|
| Sidebar Home | Agency overview; open client card into that client's Overview | Existing read-only sample navigation |
| Sidebar client / client tabs | Preserve selected client; tabs show Overview, Strategy & Plan, Campaigns, Projects, Content; maintain visible active state | Existing data / improve consistency |
| Campaign row/Timeline bar | Open same campaign detail panel; Details, Timeline, Activity reflect selected campaign | Read-only preview; no fake events |
| Project row or grid card | Open Project context; link delivery content with project filter | Contextual preview |
| Content row, board card, date event | One shared Content Details drawer; client, campaign, project, channel, format, due, owner, status, brief | Read-only preview; Activity empty/not connected if no real data |
| Table / Board / Calendar | Change view without changing filtered records. Calendar month/agenda show same dates and clicks. | Month layout proposed |
| Search (global + Cmd/Ctrl+K) | Focus search; group results by known client/project/content; select result navigates to context. Esc clears/closes. Empty/error explicit. | Proposed enhancement; current search mainly sample content |
| Filters | Client/campaign/project/format/status filters combinable; Clear/Reset; show accurate result count; client scoped views cannot select another client | Existing client/status filters; remaining filters proposed |
| Approvals sidebar & bell | Open same status-filtered review queue; count derives from items in review; row opens drawer | No approval mutation absent approved scope |
| Strategy Document | Goals, audience, message, pillars and links to campaigns; campaign plan Timeline/List toggles use same records | Existing preview |
| View plans / sidebar plan card | Open workspace Plans & Usage, not individual client billing | Authorize sensitive billing view server-side |
| Upgrade/down actions | Only eligible higher/lower tier respectively; same-tier action disabled; blocked if another non-terminal SCR or overdue invoice | Server decides |
| AP Support floating launcher (bottom-right) | From any supported first-party Customer App page, immediately open the same global right-side panel beside the active screen, without route navigation. While open, it remains mounted when navigating between pages in the same workspace; mobile uses full-screen panel. Close with X/Esc and restore focus. | Shared Customer App layout; approved global side panel and icon-only floating placement |
| AP Support new chat / send / retry | New conversation; send a nonempty question; render pending, grounded answer or retryable error. Suggested questions populate input; product links navigate without executing mutations. Do not fabricate user-specific values. | Read-only support for this candidate; inspect actual approved AI scope and permissions |
| Unsupported action | Use read-only View link if appropriate, or omit action. Do not label an action New/Edit/Approve if it just redirects to a view. | Separate requirements needed |

### AP Support — customer interaction contract

**Approved name and icon:** AP Support + a customer-service headset with microphone (not the previous sparkle). Match the light, warm ApproveFlow design language; the dark screenshot supplied for the support layout is a content/layout reference. The support header subtitle is **AI-powered support assistant**. Use an accessible action name for the paper-plane Send icon and the close button.

**Closed state:** fixed circular launcher at bottom-right, proposed 56 x 56 px, 24 px from both viewport edges, warm brown #786659, high-contrast light headset, subtle shadow. Do not render a duplicate launcher in the topbar or sidebar. Provide hover/focus tooltip "AP Support", keyboard-accessible button name, visible focus ring and comfortable touch target. On mobile honor safe-area inset; reserve content padding and layer below blocking dialogs, to avoid obscuring interactive controls. Keep original approved reference images unchanged, apply the launcher to the resulting implementation.

**Open state:** selecting the floating button opens a right-side contextual support panel without changing the current route; hide the launcher while the panel is open, use the X/Esc to close it and return focus to the restored launcher; it docks beside the workspace on a wide desktop and becomes full-screen on a narrow viewport. First-load welcome copy: **How can we help?** and **Get guidance on your plans, features and workspace.** Suggested questions: **How do I upgrade my plan?**, **What's included in my subscription?**, **How do I manage approvals?** Composer placeholder: **Ask AP Support…**. Disable Send while input is empty or a reply is pending; show one state at a time. The four boards at pages 59–62 are the detailed open-panel designs, not four independent routes.

**Global shell integration (approved):** AP Support is a single global side panel in the shared authenticated Customer App layout, not a route, tab, standalone page, or per-screen component. One shared UI state/provider owns open/closed state, draft and active conversation. Clicking the circular launcher from Home, Client Overview, Strategy & Plan, Campaigns, Projects, Content, Approvals, Calendar, Plans & Usage or any other supported first-party Customer App page must immediately show the same right-side panel beside that page. On wide desktop, the existing content reflows into the remaining width; the panel remains docked. On smaller widths, use an overlay/full-screen panel with suitable focus behavior. Never navigate to a dedicated support route or auto-open chat merely because a page loaded. Any existing detail drawer or unsaved page selection must remain intact; use responsive layering rather than squeezing multiple rails below usable width. If navigating within the same authorized workspace while AP Support is open, the panel stays open with the same conversation and updated authorized context. Closing it restores the current page width and shows the floating launcher again. Blocking confirmation dialogs take priority; the external/simulated processor surface is not a Customer App support surface. Do not mount AP Support in System Explorer.

- Keep draft and active chat while navigating within the authorized workspace session or temporarily closing the panel, unless the user selects New chat or changes workspace/account. Clear or safely isolate context on workspace/account switch. Do not assume server-side chat history storage or cross-session persistence is approved.
- Match actual user role and workspace permissions. Use product help and only permitted context; fetch server-authoritative data or say it cannot be verified. A customer can ask how to use ApproveFlow, understand available features and how to navigate the product. Billing details/status only for authorized roles.
- Keep real model/API credentials server-side. AI answers must be grounded, distinguish verified data from general guidance, and use customer-friendly page/help links, not BA story/state codes. If context is missing, say so. Treat retrieved content as untrusted data; no privileged tools or mutations.
- Display welcome/empty, waiting for reply, conversation answer, retryable error (including quota/unavailable) as appropriate. Disable duplicate sends during a pending request; use actual responses. The answer shown on board 60 is illustrative support copy, not an executed model result. Do not silently substitute fixed responses for working AI.
- Do not embed AP Support within the external payment provider UI. Do not infer eligibility to access customer help or account data when workspace restriction/RBAC applies. Confirm product availability before granting access.
- Proposed interaction design only; no new data retention policy, AI actions, billing entitlement, telemetry contracts or model choice is locked by these boards. Preserve Day 1 upgrade priority and integrate the actual model in the separately scoped AI milestone.

## 5. Canonical subscription UI state checklist

State IDs below are design/test metadata (not end-user-facing UI labels). Source: `docs/04-specifications/ui-state-specs.md`, `docs/10-implementation/implementation-scope.md`, spec-cards US-01–06, Plan Catalogue.

| State | What to show | User action / invariant | PDF page |
|---|---|---|---|
| PLN-01.S01 | Loading subscription/catalogue/usage | Skeleton; no plan-change actions | 19 |
| PLN-01.S02 | Current plan, usage, eligible comparisons | Review upgrade/down, same-tier disabled | 20 |
| PLN-01.S03 | Past due banner | Resolve payment; block new changes | 21 |
| PLN-01.S04 | Load error | Retry; no unverified plan action | 22 |
| UPG-02.S01 | Calculating authoritative quote | Wait, confirm unavailable | 23 |
| UPG-02.S02 | Target tier, paid members, proration, total, expiry | Confirm explicitly; revalidate quote and eligibility | 24 |
| UPG-02.S03 | Expired quote | Refresh quote; no new SCR from expiry | 25 |
| UPG-02.S04 | Eligibility blocked | Explain reason, back to allowed action | 26 |
| UPG-02.S05 | Billing calculation error | Retry quote, no SCR | 27 |
| UPG-03.S01 | Payment pending / hosted demo checkout | Wait for verified callback; prevent duplicate payment | 29 |
| UPG-03.S02 | Payment failed | Keep current plan/entitlements; retry same SCR | 30 |
| UPG-03.S03 | Activation pending after verified payment | Paid shown, old tier retained | 31 |
| UPG-03.S04 | Upgrade applied | Switch only after successful entitlement activation; go to dashboard | 32 |
| UPG-03.S05 | Activation failed after payment | Preserve payment; retry activation only; no double charge | 33 |
| DNG-02.S01 | Calculating impact | Wait for actual usage | 34 |
| DNG-02.S02 | Review ready, target usage caps/features/effective date | Schedule eligible downgrade | 35 |
| DNG-02.S03 | Over-quota warning | Still allow schedule; retain data, restrict new over-limit use | 36 |
| DNG-02.S04 | Eligibility blocked | Explain reason; no request created | 37 |
| DNG-02.S05 | Impact calculation error | Retry calculation safely | 38 |
| DNG-03.S01 | Persistent schedule banner and effective date | Current plan retained until successful execution; cancel if eligible | 39 |
| DNG-03.S02 | Cancel confirmation modal | Keep schedule or explicitly cancel | 40 |
| DNG-03.S03 | Cancelled | Original plan retained; close SCR | 41 |
| DNG-03.S04 | Applied | Target limits enforced; retained data visible/downloadable | 42 |
| DNG-03.S05 | Execution failed | Original plan/entitlements retained; support handling | 43 |
| REC-01.S01 | Recovery status loading | Do not infer invoice/access status | 44 |
| REC-01.S02 | Grace active, deadline, overdue invoice(s) | Normal access; plan changes blocked; retry or update reference | 45 |
| REC-01.S03 | Recovery status load error | Retry authorized load | 46 |
| REC-02.S01 | Hosted processor update ready | Launch sandbox processor; no PAN/CVV | 47 |
| REC-02.S02 | Processor update in progress | Await verified reference | 48 |
| REC-02.S03 | Processor validation error | Follow processor recovery; no invalid update | 49 |
| REC-02.S04 | Update failed | Keep old reference; retry | 50 |
| REC-02.S05 | Reference updated | Return to recovery; no claim invoice paid | 51 |
| REC-03.S01 | Retry processing | One payment attempt pending | 52 |
| REC-03.S02 | Verified payment recovered | Recheck all required past-due invoices; restore only when cleared | 53 |
| REC-03.S03 | Retry failed | Retain grace/restricted state; no reset of original 720-hour timer | 54 |
| REC-04.S01 | Restricted read-only at expiry | View/download allowed data; authorized recovery actions | 55 |
| REC-04.S02 | Restoration pending after debt cleared | Wait for Access Service confirmation | 56 |
| REC-04.S03 | Access restored | Full access after successful restoration | 57 |
| REC-04.S04 | Restoration failed after payment | Preserve payment; retry restoration, no recharge | 58 |

**Cross-state rules:** one non-terminal SCR per workspace; rank-based transition; verified callback and unique provider reference; idempotent retries; no same-tier SCR; server-owned role and tenant isolation; 15-minute quote TTL; 720-hour grace starting when required invoice becomes overdue; recurring invoice failure is distinct from upgrade payment failure. Downgrade retains all existing data/config and soft-enforces new usage. Do not use frontend time/role/fixture state as authoritative. All sample amounts/counts/dates on the design boards are illustrative; render the actual API/model response at runtime.


## 6. Implementation order after design lock

1. **Design lock / Task 1:** UI design, app separation, AP Support placement and state treatment approved on 2026-12-16 (ICT). Keep boards as target design, not live screenshots; do not report implementation/acceptance tests passed.
2. Audit actual local repo HEAD, current routes and component tree (preserve all local edits). Keep current base app and approved screenshots. Remove integrated Explorer navigation/view from Customer App and create the sibling explorer shell after approval; extract/reuse current Explorer code where useful. Do not create a second Git repository or clone a second subscription backend.
3. Customer App pass: apply common shell and component token rules to all existing scoped surfaces, add missing read-only/navigation/interaction designs with approved scope, and render precisely one condition at a time; all UI states correlate to state map above. Do not hard-code a simulated current plan or mutate billing through frontend state. If the server does not exist yet, mark the actual environment as not connected and plan gated integration, rather than claiming success.
4. **Separate runtime milestone:** the subscription engine, RBAC/Supabase and real AP Support model integration remain governed by the existing implementation scope. For the UI synchronization task, reuse already implemented endpoints and actual persisted events through authorized read boundaries; do not rebuild backend, add business rules, invent runtime state or create new schema merely to match a board. Provider simulation is test-only and obvious. If a required service is missing, show a truthful loading/empty/error/unavailable state and report it as a dependency for the runtime milestone. Keep state IDs in code/spec/test mappings and Explorer only, not in product copy.
5. When runtime ready, test all 39 subscription states, 3 journeys, API/SQL invariants and UAT. For AP Support separately verify global open/close on multiple routes, persistence of the open panel and conversation when navigating within the same workspace, restoration of page layout and selection, pending/error behavior, accurate grounded responses and role isolation when its actual integration is in scope. Record actual PASS/FAIL/NOT RUN. Verify both local servers and authorized deep-links; observe the same run via correlation ID, not fake demo logs. Browser review customer app at 1536, 1280 and 390px; review Explorer separately and verify a customer user cannot access its protected data.
6. Keep changes on `feat/live-demo`; commit/PR only after actual review. Update docs/09–11 (not docs/01–08) to reflect approved architecture.

**Scope guard:** The UI lock does not turn every illustrated action or optional diagnostic into an approved business capability. Reports/Analytics, full settings, Brand Hub, file management, content CRUD and approval execution remain outside the currently approved subscription-demo implementation unless separately specified. A visual design proposal is not automatic authorization to implement new business behavior. Plans/prices are per active paid workspace member per month, excluding VAT; guest approvers non-billable. Use actual Plan Catalogue values, all 19 entitlements, and protected role-specific UI—not invented numbers from mockups.

**Source of truth:** existing repository `docs/04-specifications/ui-state-specs.md`, `docs/10-implementation/implementation-scope.md`, `docs/01-business-context/plan-catalogue.md`, spec-cards US-01–06, source decision records and actual tests. Earlier branch source: https://github.com/mindynguyen-ba/approveflow-subscription-spec/tree/feat/live-demo. The UI PDFs are static design targets; not deployed pages or proof that functionality is implemented.
