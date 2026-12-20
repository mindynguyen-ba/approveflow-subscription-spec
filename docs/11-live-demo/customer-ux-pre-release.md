# Customer App UI/UX · Pre-release

> **Historical.** Customer App usability review from before Release 1 approval. [Release 1 portfolio status](../../README.md#release-1--live-portfolio)

## 1) Goal

Close the audited Customer App usability issues and verify the resulting local candidate against the Journey 1 baseline. Release remains on hold.

## 2) Role in pipeline

Checkpoint → baseline capture → release-critical fixes → data and navigation fixes → regression review → PO UI/UX approval. Git synchronization and release candidate preparation follow separately.

## 3) Input

The PO audit at approximately 1363 × 936, local checkpoint `2ff9041`, the existing fictional client workspace, and the approved Journey 1, Grafana and AP Support evidence. [Baseline audit screenshots](evidence/customer-ux)

## 4) Output

| ID / priority | Current behavior and cause | Files and implementation approach | Acceptance | Business impact | Status, tests and evidence | Commit / risk |
| --- | --- | --- | --- | --- | --- | --- |
| UX-02 · High / A | Closing resets unmounted form values | Workspace, record and strategy editors · Compare actual form values and confirm discard | Keep values, discard resets, pristine and saved close normally | Interaction | PASS · Keep/Discard, untouched, Escape, backdrop and browser Back · [Before](evidence/customer-ux/before-content-editor.png) · [After](evidence/customer-ux/after-1363-discard.png) | `44f1fae` |
| UX-03 · High / A | Static mock identity coexists with a protected billing context | Workspace, billing sign-in and Support · Present one state based on existing context | Clear preview, sign-in and restricted states. Preserve protected route on sign-in | Presentation over existing auth | PASS · preview and actual local sign-in, plan access and sign-out. Controlled 401 clears protected UI · [Before](evidence/customer-ux/before-session.png) · [After](evidence/customer-ux/after-1363-session.png) | `44f1fae` |
| UX-04 · High / A | Audited 503 matches a configuration failure in server stdout. Status-only UI offers Retry for every failure | Support · Match guidance and actions to existing status and error code. Render validated citations | Sign-in or permission guidance, contextual retry, scoped questions and traceable references | Presentation over existing API | PASS controlled · retry, session expiry, citations and failure status. Live Gemini rerun BLOCKED · [Before](evidence/customer-ux/before-support.png) · [After](evidence/customer-ux/after-1363-support.png) | `44f1fae` · Model key needed for live replay. |
| UX-05 · High / A | Detail and support panels reduce available layout width | Workspace and Support styles · Responsive detail, stable navigation and a single contextual surface | Owner and table remain accessible, mobile overlays and focus work | Presentation | PASS · Owner remains visible at 1363 px. Six viewports checked · [Before](evidence/customer-ux/before-approvals-detail.png) · [After](evidence/customer-ux/after-1363-approvals-detail.png) | `44f1fae` |
| UX-13 · High / A | Editor actions scroll with the body | Record and strategy editors · Fixed actions and separately scrollable fields | Submit and cancel visible through validation and mobile layout | Presentation | PASS · footer stays visible in all six viewports · [Before](evidence/customer-ux/before-content-editor.png) · [After](evidence/customer-ux/after-1363-content-editor.png) | `44f1fae` |
| UX-14 · Medium / A | Floating support button can cover detail or page controls | Workspace header, Support styles · Reserve launcher space | Support accessible without covering interactive content | Presentation | PASS · support opens from header and mobile overlay closes · [Before](evidence/customer-ux/before-support.png) · [After](evidence/customer-ux/after-1363-support.png) | `44f1fae` |
| UX-15 · Medium / A | Activity tabs expose placeholder content | Detail views · Hide unsupported activity | Details retain useful views | Presentation | PASS · unsupported Activity removed from Content and Campaign detail · [Before](evidence/customer-ux/before-approvals-detail.png) · [After](evidence/customer-ux/after-1363-approvals-detail.png) | `44f1fae` |
| UX-06 · Medium / B | Collection total ignores calendar month | Content collection and calendar · Count filtered due dates in the current month | Correct count after month/filter changes | Data display | PASS · empty month, visible month count and client filter · [Before](evidence/customer-ux/before-calendar.png) · [After](evidence/customer-ux/after-1363-calendar.png) | `44f1fae` |
| UX-07 · Medium / B | Fixed sample month with no Today action | Calendar · Use the existing UTC date-only convention | Today returns to current month and announces the current day | Interaction | PASS · Today returns to current UTC date with aria-current · [Before](evidence/customer-ux/before-calendar.png) · [After](evidence/customer-ux/after-1363-calendar.png) | `44f1fae` |
| UX-09 · Medium / B | Overview selects the first campaign automatically | Workspace routes and client dashboard · Explicit campaign selection and history | Overview is clear and valid campaign links restore context | Interaction | PASS · explicit selection, client switch, deep link and Back/Forward · [Before](evidence/customer-ux/before-client.png) · [After](evidence/customer-ux/after-1363-client.png) | `44f1fae` |
| UX-10 · Medium / B | Fixture campaign name and work headline share the same display position | Campaign fixture consumers · Primary campaign name, separate work headline | Consistent names without renaming records | Data display | PASS · one campaign name, work headline shown separately · [Before](evidence/customer-ux/before-client.png) · [After](evidence/customer-ux/after-1363-client.png) | `44f1fae` |
| UX-11 · Medium / B | Planning quarter and campaign date range use ambiguous labels | Client dashboard · Label existing date concepts and derive dates from source | Campaign schedule is consistent | Data display | PASS · campaign schedule from fixture dates, planning period labeled separately · [Before](evidence/customer-ux/before-client.png) · [After](evidence/customer-ux/after-1363-client.png) | `44f1fae` |
| UX-01 · Scope gate / C | Approval is a generic browser-local status edit | Workspace local fixtures and content editor · Assess role and transition enforcement | Direct actions require existing reviewer permission and transition checks | New business controls needed | BLOCKED · PO scope approval for server-authorized decisions | Existing status editor retained |
| UX-08 · Medium / C | Client sidebar toggles between campaigns and functions | Workspace client menu · Reuse existing routes and show a consistent hierarchy | Active and collapsed navigation preserve context | Interaction | PASS · consistent client sections and desktop collapse/expand · [Before](evidence/customer-ux/before-client.png) · [After](evidence/customer-ux/after-1363-client.png) | `44f1fae` |
| UX-12 · Medium / C | Search lacks campaign fixtures and has two entry points | GlobalSearch · Add existing fictional campaign records and reuse routing | Grouped results navigate within current demo data | Interaction | PASS · one search surface with grouped campaign, project and content results · [Before](evidence/customer-ux/before-client.png) · [After](evidence/customer-ux/after-1363-client.png) | `44f1fae` |

## 5) Core logic

Keep screen state and presentation in the Customer App. Use existing billing and support permissions, immutable evidence and isolated regression fixtures.

## 6) Dependencies

Local Customer App, installed test dependencies and Chrome. Existing hosted demo configuration is used only for authorized checks. Gemini and the Loki pipeline are verified against the credentials and log streams available for each test.

## 7) Failure modes

Billing or provider faults, browser storage errors, and small-screen overflow must remain visible. Record exact PASS, FAIL, NOT RUN or BLOCKED for each completed check. The historical AP Support HTTP 503 remains separately tracked. [Previous investigation](activation-503-investigation.md)

## Current local follow-up

| Audit items | Local result |
| --- | --- |
| UX-07 | **PASS · UI regression.** Today reads the current UTC date when clicked, including after a month rollover with the calendar still open. The active client filter persists. |
| UX-09 · UX-11 | **PASS · UI regression for selection.** Client Overview opens a campaign list before showing details. Explicit campaign links still restore the selected record. Timeline month labels and widths come from the existing planning period, and campaign dates stay tied to the selected record. |
| UX-04 | **PASS · UI regression for rate limits.** AP Support disables sending and retry during the server's `Retry-After` window. The user can retry after the wait. The test uses a controlled 429 response. |
| UX-01 | **PO decision required.** Direct approval actions remain outside this UI pass. |

The existing browser regression and Journey 1 runtime evidence remain in place. [Customer UX evidence](evidence/customer-ux) · [Frozen Grafana baseline](j1-subscription-operations.md#product-ownerapproved-visual-baseline)

## Verification and phase review

| Phase | Executed results | Findings and follow-up |
| --- | --- | --- |
| A · Release-critical UX | First batch passed typecheck, web 24/24, UI 18/18 and production build. Chrome identified table clipping at 1363 px. The final rerun shows Owner and the detail panel together at that width. Forms preserve input on Keep editing and keep the action footer in view. | Final review includes desktop and mobile sign-in, support guidance, validation layout and discard evidence. [Mobile form](evidence/customer-ux/after-390-content-editor.png) · [Mobile support](evidence/customer-ux/after-390-support.png) · [Authenticated plans](evidence/customer-ux/after-1363-authenticated.png) |
| B · Calendar and client data | Month counts, client filters, Today, explicit campaign selection and canonical schedule passed. Browser detected the sticky header backdrop compositing over a search result. Removing the redundant backdrop effect corrected it. | The unchanged fixtures provide campaign dates and planning-period dates. The former work headline is still visible as a distinct label. [Calendar](evidence/customer-ux/after-1363-calendar.png) · [Client overview](evidence/customer-ux/after-1363-client.png) |
| C · Existing navigation capabilities | Sidebar collapse and expansion, campaign group search and deep links passed. Search operates on the current fictional workspace and browser-local records. | Direct approval is scope-gated. Generic status edits in browser storage provide no server-authorized reviewer checks or transition enforcement. See PO decisions below. |

### Final test status

- **PASS** Repository validator, Python 23/23, TypeScript, web 24/24, UI 19/19 and local Next.js production build. **NOT RUN** Lint has no script in the project.
- **PASS** Chrome at 1920 × 1080, 1536 × 960, 1363 × 936, 1024 × 768, 768 × 1024 and 390 × 844. Checks include page overflow, detail usability, safe support access, draft protection, month count and campaign history. Physical-device testing was **NOT RUN**. [Browser evidence](evidence/customer-ux/browser-regression.json)
- **PASS** Local Supabase regression `440e4b30` executed 65 HTTP and 15 SQL checks with new synthetic fixtures. It covered Basic → Pro, payment and activation retries, pending activation recovery, callback idempotency, role and workspace isolation, one successful payment and correct final plan. Signed-in local browser accessed plans and returned to preview after sign-out. [HTTP and SQL evidence](evidence/customer-ux/journey1-local-api-sql.json)
- **PASS controlled** AP Support assertions covered session and origin, citations, sanitized logs, quota, timeout, retry, invalid model responses and the read-only request context. **BLOCKED** Live Gemini was unavailable in this demo process because no key was configured. The earlier 6/6 live result remains historical evidence. [Prior evaluation](ap-support-runtime.md)
- **PASS read-only** Runtime stdout and Loki were examined for the audit request. The direct Loki query found zero matching rows and seven support rows in a control query. **BLOCKED** The Grafana HTTP proxy returned 401 using the available local credentials. Dashboard republish and a new end-to-end ingestion run were **NOT RUN**. No observability configuration changed in this batch. [Request reconciliation](evidence/customer-ux/support-request-reconciliation.json)
- **NOT RUN** A new human UAT-01–04 sign-off. The previously approved Human UAT and hosted fixtures remain the accepted business baseline. [Human UAT and PO decision](test-evidence.md#human-uat--journey-1--17-december-2026-ict)

### PO decisions and release blockers

- **UI/UX review.** Review the updated local candidate and confirm the visual and interaction changes. The approval action in UX-01 needs separate scope only if it must ship. Reuse of the generic status update would expose a decision control without reviewer checks, state enforcement or a real workspace audit trail. A supported action would require approved reviewer permissions and transition rules, plus server-side authorization and persistence. Request changes has the same gap.
- **Integration review.** A new live AP Support smoke needs the approved demo key in the candidate environment. A new Grafana UI check needs a current login. The inspected audit 503 is a configuration failure in the preview process and is distinct from the prior unknown historical 503.
- **Release HOLD.** Git synchronization, from-clean release candidate and protected Vercel preview remain gated. Follow the approved release checklist after UI/UX review. [Day 3 gates](day-3-pre-release.md)
