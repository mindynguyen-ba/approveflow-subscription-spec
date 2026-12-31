# ApproveFlow — Codex UI Implementation Prompt

> **System Explorer superseded · 17 December 2026 ICT.** Section 4 and all Explorer-specific implementation and acceptance instructions below are retained for reference. The current Grafana OSS plan is awaiting review. [Impact assessment](../../10-implementation/j1-observability-impact-assessment.md)

**Design locked:** 16 December 2026 (ICT)  
**Execution target:** existing local repository `approveflow-subscription-spec`, branch `feat/live-demo`  
**Task type:** implement and verify approved cross-page UI synchronization, plus the two-app frontend separation; not a new product or unapproved backend project.

## Prompt (copy into Codex)

Implement the approved ApproveFlow UI baseline in the **existing local repository** `mindynguyen-ba/approveflow-subscription-spec`, on `feat/live-demo`. The attached design-lock package is the only final visual/handoff package. Work in the current repository; do not create a new repository, rename the branch, force-checkout, discard local edits, or create a new branch/PR. Do not deploy, push, or commit until I have reviewed your implementation.

### 1. Inspect before editing

Read `ApproveFlow - Split App Design Handoff.md` in full, both visual PDFs, and the two AP Support PNG previews. Inspect applicable AGENTS.md files, `git status`, current branch/HEAD, actual route tree, existing components/styles/assets, package scripts, current API/data adapters, and the existing BA baseline. Keep any user changes intact. If the current branch is not `feat/live-demo`, stop and tell me; do not silently switch or reset anything.

The canonical business sources in the repo (including docs/01–08, spec-cards, UI state specs, plan catalogue, implementation scope and decision records) remain authoritative for rules, data, entitlements, RBAC and state transitions. This package is authoritative for the newly approved UI layout, naming and interaction contract. If a visual fixture conflicts with actual data or rules, preserve authoritative business behavior and report the conflict. Do not rewrite the BA baseline.

Before editing, summarize the actual existing screen/route inventory, visual inconsistencies, shared component opportunities, and missing runtime dependencies. Then implement the UI changes, rather than stopping at a plan.

### 2. One cohesive Customer App — port 3000

Keep the existing `apps/web` app. Use the approved warm editorial design and visual hierarchy, existing approved artwork, and consistent reusable tokens/components. Standardize the workspace shell (sidebar, topbar, client navigation), typography, spacing, icons, buttons, forms, tables, tags, status pills, drawers, dialogs, badges, tabs, filters, skeletons, notices and empty/error states. Preserve product identity and existing authorized navigation. Prefer extending/reusing components over cloning pages. Apply the same design across **all current in-scope customer screens**, not just Client Overview and Strategy & Plan.

Use the Customer App PDF page inventory in the handoff:
- Home, All Content (table/board), Approvals, Calendar (month/agenda).
- Client Overview, Strategy & Plan (timeline/list and strategy document), Campaigns, Projects and Client Content; consistent contextual details.
- Global search, filters, empty/loading/error states and entitlement gates.
- Plans & Usage, upgrade preview/checkout/status, downgrade review/schedule/cancellation, payment recovery/restriction/restoration.
- AP Support (see below).

**62 review boards are not 62 routes.** Implement the existing/appropriate route and reusable components with one actual condition shown at a time. Map the 39 canonical subscription UI states to server-owned runtime states; never render a gallery of variant cards or expose US IDs, state IDs, SCR internals, event logs, developer rules, test selectors or System Explorer in customer navigation or copy. Preserve the two original reference screenshots as visual guidance; do not copy their example counts, pricing or dates into business logic.

All supported buttons, tabs, search, filters, view switches, row/card details and back/close navigation should work. Do not fake CRUD, analytics, file management or approval execution outside the approved scope. Omit an unsupported mutation or use an honest read-only navigation action. Do not hardcode success or create fixed fake model replies. Use actual permitted data where integrated; existing explicitly labeled synthetic fixtures may remain for genuinely mock-only workspace display. For unavailable runtime dependencies, show honest empty/loading/error/unavailable states and list the gap.

### 3. AP Support — one global floating launcher + side panel

The feature name is **AP Support**, never AP Copilot. Use a customer-service headset with microphone, not AI sparkles. Match the PNGs: a circular 56×56 px warm-brown (#786659) button with white headset, bottom-right with 24 px margin (adapt for safe areas), no duplicate topbar or sidebar Support entry. Add an accessible name, tooltip, focus treatment and non-overlapping placement.

Mount a single Support component/provider in the shared authenticated Customer App layout so clicking it on ANY supported first-party page immediately opens the same right-side panel, without routing away. On wide desktop, reflow the current page into the remaining width; on narrow screens use a responsive overlay/full-screen panel. While open, hide the launcher; close with X/Esc, restore focus and page width. Retain current screen selection and existing drawers/drafts. While navigating within the same workspace, preserve open panel, active conversation/draft and update only authorized context. Clear/isolate context on workspace/account change. Do not auto-open on ordinary page load. Blocking dialogs and the hosted/sandbox payment processor take precedence; do not mount Support inside a third-party payment surface or Explorer.

Use PDF pages 59–62 for welcome, conversation, pending and retryable error. Include New chat, suggested questions, composer and actual Send/retry behavior. Reuse existing AI endpoint if implemented and authorized; missing service must remain a truthful integration gap (no canned replies presented as AI). Do not make new privileged tools or subscription/payment/access mutations through chat. Only authorized workspace facts and grounded product assistance; secrets server-side. Do not assume a new chat retention policy.

### 4. System Explorer — superseded design

Extract/refactor the current integrated Explorer into `apps/explorer/` (a sibling frontend in the same repository); remove Explorer from all customer-facing menus/routes/links. Make its own layout and core tabs: System Flow, Runtime Events, Requirements. The fourth AI Activity board is conditional on existing approved authorized telemetry; do not invent telemetry or a second chatbot in order to fill it. Use the System Explorer PDF as visual guidance. Provide the configurable Open customer app link from Explorer; do not add the reverse link for ordinary customers.

Run both local frontends independently on `http://127.0.0.1:3000` and `http://127.0.0.1:3001`. Reuse one existing backend, Supabase database, business logic and real event/correlation identifiers. No second subscription engine, database or fabricated event timeline. Expected specification flows are distinct from actual runtime evidence. Protect operator-only data server-side, require actual authorization and tenant scope; port separation or correlation ID alone is not authorization. Never expose service-role/API keys or raw customer conversations to browser clients. Use a configured approved origin / authenticated server-side read boundary; if a requisite protected endpoint is missing, show not connected and report the missing dependency.

### 5. Keep scope and business behavior intact

This is the UI synchronization task on the existing live-demo branch. Do not redesign the approved UI, invent new business requirements, replace working APIs, change canonical pricing, weaken role checks, or introduce migrations/schema/database changes just to support visuals. Existing server-owned rules and workflows remain in control; use current authoritative values, current role/tenant restrictions and actual entitlement checks. Preserve payment/activation retry semantics, quote expiry, open request and idempotency guards. Do not claim the complete runtime or all 39 states are implemented simply because their designs exist. Preserve Day 1 core upgrade priority; list missing backend, auth, AI or telemetry integration separately for the appropriate milestone.

### 6. Verification and delivery

- Start both local dev servers using actual project scripts; provide exact run commands and URLs.
- Run the repository's available typecheck, lint, build and tests; report actual outcomes. Fix regressions attributable to your changes. If scripts or services are missing, state NOT RUN and why.
- Visually inspect existing in-scope routes against the PDFs (especially the two locked client screens), at desktop 1536 px, narrower desktop 1280 px and mobile ~390 px. Check spacing, page/drawer reflow, long text, clipping, horizontal overflow, keyboard focus and interaction states.
- Verify customer pages have no technical state/US IDs, state-gallery UI or Explorer navigation. Verify AP Support opens on multiple routes, remains open across same-workspace navigation, retains current chat/draft, closes correctly, does not obscure other actions, and handles loading/error.
- Exercise actual implemented upgrade happy/failure and other currently supported journeys; in test output distinguish UI visual review, mock data, runtime execution and missing coverage. Verify separate Explorer protected access and real event display only when the backend is connected. Do not fabricate evidence or assert authorization passed if it was not tested.
- Finish with: changed-file/repo tree summary; actual routes and implemented interactions; screenshots or reproducible verification of representative screens; test/build results PASS/FAIL/NOT RUN; remaining gaps/assumptions and next steps. Update docs/09–11 only as appropriate to record actual architecture/running instructions/results; leave docs/01–08 and spec-cards intact. Leave changes on `feat/live-demo` for my review, without commit/push/PR/deploy.

Do the implementation in the workspace. Do not simply reproduce the mockup images as static pages or return another design document.
