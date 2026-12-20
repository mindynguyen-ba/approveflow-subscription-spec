# Customer App UI/UX · PO review

> **Historical.** Customer App design review from before Release 1 approval. [Release 1 portfolio status](../../README.md#release-1--live-portfolio)

## 1) Goal

Make ApproveFlow easier to use from the workspace through Basic → Pro. The local candidate is ready for PO UI/UX review. Release is **HOLD**.

## 2) Role in pipeline

Passing checkpoint → shared design → pilot screens → Journey 1 and workspace screens → local regression → PO UI/UX review → release preparation after Release Approval.

## 3) Input

The PO refinement brief, approved palette, visual references, existing fictional creative work and isolated Supabase test workspaces. The accepted Journey 1 business approval, BA specification, Human UAT-01–04 and frozen Grafana dashboard are the baselines. [Human UAT and business approval](test-evidence.md#human-uat--journey-1--17-december-2026-ict) · [Frozen Grafana dashboard](baselines/j1-subscription-operations.json)

## 4) Output

[Local demo](http://127.0.0.1:3350/) · [Plans & usage sign-in](http://127.0.0.1:3350/plans)

| Brief | Result | Verification |
| --- | --- | --- |
| 1–3 · Objective and safeguards | **PASS** | Safe checkpoint `c0f80a6` with required migrations and evidence. Before capture, repository validation, Python 23/23, web 24/24, UI 20/20, typecheck and production build passed. |
| 4 · Shared design | **PASS** | Neutral surfaces, compact typography, local Inter Variable, shared controls, visible focus and status colors. Chrome loaded the font in all six viewports. Metadata in `#666664` reaches at least 4.69:1 on the tested surfaces, and the primary action reaches 15.13:1. |
| 5 · Workspace shell | **PASS** | Work, Clients and Workspace use stable navigation, selected states and existing routes. Desktop sidebar collapses. One search surface supports Cmd/Ctrl+K. In-place detail preserves the current list state. AP Support opens from the header. |
| 6 · Overview | **PASS** | Workspace metrics, review queue, upcoming dates and clients use the current demo records. Usage on Plans & usage comes from billing and reflects a different source. |
| 7 · Content, Projects, Campaigns and Board | **PASS** | Shared rows, content sort and existing filters, clear statuses and dates, and readable detail. Board scroll stays in its region. Creative previews and entity relationships remain usable. |
| 8 · Approvals queue | **PASS** | Review queue derives from the existing review statuses. The detail panel keeps Delete in its overflow with confirmation. |
| 8 · Direct Approve / Request changes | **BLOCKED** | The current review workflow edits browser-local record metadata. Direct decisions require reviewer permissions, enforced transitions and persistence. [Existing UX-01 assessment](customer-ux-pre-release.md#po-decisions-and-release-blockers) |
| 9 · Detail and forms | **PASS** | Responsive inspector, grouped fields, sticky form actions and discard protection. The unsupported Activity tab is hidden. Chrome exercised Escape, Keep editing and Discard. The previous checkpoint covers backdrop and internal navigation. |
| 10 · Calendar | **PASS** | Count follows month and filter. January's empty state shows zero. Today preserves the UTC date-only convention and the current-day marker remains distinct from the selected day. |
| 11 · Client workspace | **PASS** | Clicking Lumi opens Overview. Campaign links explicitly select a campaign, and Back returns to Overview. The selected campaign name and fixture dates are authoritative. The work headline and planning window are labeled separately. |
| 12 · Global Search | **PASS** | Searching “holiday” returned a grouped campaign result and opened the matching deep link. Search reads existing local demo records and follows app routing. |
| 13–14 · Plans, price and Journey 1 recovery | **PASS** | Basic and Pro, quote, checkout, payment pending/failure/verification, activation pending/failure/retry and applied verified through local UI and API evidence. Price displays per paid member per month excluding VAT. Billing cycle, paid seats and status use real session data. Recovery uses the existing SCR. |
| 14 · Recurring invoices / expanded payment history | **DEFERRED** | The current summary provides supported recovery details and explains the demo scope. Recurring invoicing and a fuller history require a separate scope. |
| 15 · Authentication | **PASS** | Preview, authenticated billing and protected states use the existing session. An actual local Owner sign-in and HTTP role/workspace checks passed. |
| 15 · AP Support | **PASS** | Local user-visible configuration error, Retry and request ID verified. Controlled tests covered source citations, read-only context, session isolation, provider quota and timeout, sanitized logging and code-specific feedback. |
| 15 · Live Gemini | **BLOCKED** | This local demo process lacks the Gemini key. The prior 6/6 live evaluation remains evidence for that earlier run. [AP Support runtime evaluation](ap-support-runtime.md) |
| 16–17 · Responsive and staged implementation | **PASS** | Shared design and pilots were reviewed before rolling out the workspace. Chrome passed at 1920 × 1080, 1536 × 960, 1366 × 768, 1280 × 800, 1024 × 768 and 390 × 844. Review caught and fixed Owner column wrapping and phone-width overflow. |
| 16 · Physical-device and assistive-technology QA | **NOT RUN** | Responsive evidence uses desktop Chrome viewport emulation and targeted keyboard checks. |
| 18 · Journey 1 regression | **PASS** | Three end-to-end browser journeys on fresh local fixtures, 65 HTTP and 15 SQL checks. Recorded payment and activation behavior, isolation and recovery. |
| 18 · Telemetry compatibility | **PASS** | Fresh AP Support HTTP 503 configuration event and billing HTTP 200 both matched in Loki by response request ID through the existing Alloy pipeline. The Grafana dashboard JSON is identical to the checkpoint. |
| 18 · Grafana visual re-review and new Human UAT sign-off | **NOT RUN** | Local Loki ingestion was verified directly. Existing Grafana and Human UAT evidence remain the reference for those approvals. |
| 19–20 · Git and handoff | **PASS** | Local candidate branch `codex/customer-app-refinement`. Checkpoint `c0f80a6`, UI implementation `e7effe0`, and this report with evidence at the branch tip. Release remains HOLD. |

### Before and after

| Screen | Desktop | Mobile |
| --- | --- | --- |
| Overview | [Before](evidence/customer-refinement/before-1366-overview.png) · [After](evidence/customer-refinement/after-1366-overview.png) | [Before](evidence/customer-refinement/before-390-overview.png) · [After](evidence/customer-refinement/after-390-overview.png) |
| Content and detail | [Before](evidence/customer-refinement/before-1366-content.png) · [After](evidence/customer-refinement/after-1366-content.png) | [Before](evidence/customer-refinement/before-390-content.png) · [After](evidence/customer-refinement/after-390-content.png) |
| Current subscription | [Before](evidence/customer-refinement/before-1366-subscription.png) · [Basic](evidence/customer-refinement/after-1366-subscription.png) · [Pro](evidence/customer-refinement/journey-activation-retry-applied.png) | [Before](evidence/customer-refinement/before-390-subscription.png) · [Basic](evidence/customer-refinement/after-390-subscription.png) · [Pro](evidence/customer-refinement/journey-payment-retry-applied.png) |
| Client Overview | [Before](evidence/customer-refinement/before-1366-client.png) · [After](evidence/customer-refinement/after-1366-client.png) | [Before](evidence/customer-refinement/before-390-client.png) · [After](evidence/customer-refinement/after-390-client.png) |

[Full screenshot and test evidence](evidence/customer-refinement/) · [Viewport results](evidence/customer-refinement/responsive.json) · [Keyboard and contrast checks](evidence/customer-refinement/interaction-checks.json)

### Regression evidence

- **PASS** Repository validation, Python 23/23, TypeScript, web 24/24, UI 21/21 and production build.
- **PASS** Chrome happy path, declined payment retry and failed activation retry ended in Pro. Each fixture had one SCR and one successful payment. Basic stayed active before recovery, and activation retry reused the verified payment. [Browser and PostgreSQL results](evidence/customer-refinement/journey-browser.json)
- **PASS** Local run `44da7b6d` passed 65 HTTP and 15 SQL checks. It verified duplicate callback and concurrent protection, stale quotes, interrupted activation and resume, role and cross-workspace isolation, idempotency and plan state. The payment provider was the sandbox. [HTTP and SQL results](evidence/customer-refinement/journey-api-sql.json)
- **PASS** Two fresh request IDs matched structured allowlisted events in Loki. [Loki matches](evidence/customer-refinement/observability.json)
- **NOT RUN** New hosted, Vercel or public release checks. The working candidate used a local app and local Supabase with isolated fixtures.

## 5) Core logic

Use the workspace demo records for content, scheduling and creative assets. Read authenticated plan data and permitted recovery actions from the existing billing API. Keep the approved billing state machine and AP Support behavior in their existing backend.

## 6) Dependencies

The local candidate uses Node/Next.js, Chrome, the seeded local Supabase workspace and the existing demo account. AP Support needs a configured Gemini key for live answers. The Inter Variable file and license are bundled locally. [Demo sign-in setup](basic-to-pro-verification.md#local-run) · [Inter](https://rsms.me/inter/)

## 7) Failure modes

- **AP Support audit.** Request `59a34b67-3096-4b24-9d61-8cfbddd1d5cc` matched structured runtime stdout with HTTP 503, category `configuration` and zero provider latency because the preview lacked model configuration. Its Loki query returned no record. Its Grafana proxy query returned HTTP 401. The previously accepted historical HTTP 503 still has an unknown root cause. [Audit reconciliation](evidence/customer-ux/support-request-reconciliation.json) · [Historical incident](activation-503-investigation.md)
- **PO decisions.** Review the local Customer App on desktop and mobile. Keep direct Approve/Request changes deferred unless reviewer permissions, transition rules and persistence enter approved scope. Decide whether a new live Gemini smoke is required for this candidate.
- **Release gates.** After UI/UX review and explicit Release Approval, follow the existing release checklist for Git synchronization, a clean release candidate and protected Vercel verification. [Day 3 release gates](day-3-pre-release.md)
