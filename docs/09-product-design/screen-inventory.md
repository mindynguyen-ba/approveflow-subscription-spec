# Screen inventory

The approved [split-app handoff](ApproveFlow%20-%20Final%20UI%20Design%20and%20Codex%20Handoff/ApproveFlow%20-%20Split%20App%20Design%20Handoff.md) maps the Customer App boards and the 39 canonical subscription states. See the [local review and remaining gaps](../11-live-demo/customer-ui-review.md) for exact routes and verification.

| Area | Available in the local preview | Runtime dependency |
| --- | --- | --- |
| Agency | Home, grouped search, All Content table/board/calendar, approvals queue, month/agenda and read-only content details | Workspace data and permissions. Content CRUD and moderation require separate requirements. |
| Client | Overview, Strategy & Plan timeline/list/document, Campaigns, Projects, Content and contextual details | Authenticated workspace records and authoritative entitlements. The timeline gate currently uses the sample workspace's catalogue tier. |
| Plans & Usage | Canonical catalogue and 19 entitlement rows. Signed-in billing roles see the current subscription, measured fixture usage and eligible actions. | US-01 broader lifecycle scenarios. |
| Upgrade | Basic → Pro quote, sandbox checkout, payment and activation outcomes and retries. | See the [runtime verification](../11-live-demo/basic-to-pro-verification.md). |
| Downgrade | Sample impact and quota warnings | US-04/05 authoritative review, scheduling, cancellation and cycle-end execution. |
| Payment recovery | Disconnected payment status view | US-06 invoices, grace/restriction, processor-hosted payment update, retries and access restoration. |
| AP Support | Global launcher, panel, suggestions, drafts, send, pending and retryable unavailable state | Authenticated grounded replies and authorized workspace facts. |

Condition and story identifiers are specification metadata. The [UI State Specifications](../04-specifications/ui-state-specs.md) define the business conditions for runtime integration.
