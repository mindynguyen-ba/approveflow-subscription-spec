# SPEC-US-06 — Grace Period & Recurring Payment Recovery

> **Derived Execution View (1-View Spec Card)** — Built for Developers and QA to scan in 60 seconds.  
> **Source of Truth:** [User Stories](../docs/04-specifications/user-stories.md) · [Functional Requirements](../docs/04-specifications/functional-requirements.md) · [Business Rules](../docs/03-process-and-states/business-rules.md) · [Scope & Constraints](../docs/01-business-context/scope-and-metrics.md) · [Main Cockpit](../docs/02-requirements-map/main-cockpit.md)

---

## TL;DR — Spec Summary

| Field | Specification |
| --- | --- |
| **Spec ID & Jira** | `SPEC-US-06` · Jira [`SUB-9`](https://mindyworkflows.atlassian.net/browse/SUB-9) (`Epic: SUB-3`) |
| **External Links** | [Confluence FR (`229429`)](https://mindyworkflows.atlassian.net/wiki/spaces/~712020023d2d45822847ceae0a13314552bb4b/pages/229429) · [Confluence Rules (`98325`)](https://mindyworkflows.atlassian.net/wiki/spaces/~712020023d2d45822847ceae0a13314552bb4b/pages/98325) · [Confluence API/SQL (`229453`)](https://mindyworkflows.atlassian.net/wiki/spaces/~712020023d2d45822847ceae0a13314552bb4b/pages/229453) · [Figma Canvas](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?m=auto&t=QUePBz10uS19CFF2-6) |
| **Status** | `BASELINED — SIMULATION` (API/SQL/UAT: `DESIGNED — NOT EXECUTED`) |
| **Canonical Slices** | [`SL-REC-01`](../docs/02-requirements-map/main-cockpit.md) (Enter Grace) · [`SL-REC-02`](../docs/02-requirements-map/main-cockpit.md) (Retry payment) · [`SL-REC-03`](../docs/02-requirements-map/main-cockpit.md) (Restrict) · [`SL-REC-04`](../docs/02-requirements-map/main-cockpit.md) (Restore) |
| **Primary Endpoints** | `API-01` `GET .../subscription-context` · `API-04` `POST /invoices/{invoice_id}/payment-attempts` · `API-05` `POST /webhooks/payment-results` |
| **Affected Entities** | `subscription`, `invoice`, `payment_attempt`, `access_transition` (`SCR: N/A`) |
| **Critical Guards** | Fixed 30d/720h Grace (`DEC-GRACE-01`) · Processor-hosted card update (`CON-INT-01`) · Restore only when 0 `PAST_DUE` (`SQL-06`) |

---

## 1. Context & Goal

- **Actor:** `Billing Admin` / `Workspace Owner` (user recovery); Billing System / Timer / Access Service (automated restriction & restoration).
- **Precondition & Boundary:** Recurring cycle renewal payment fails, leaving a required invoice `PAST_DUE`. **Important:** Payment failure recovery operates directly on `Subscription` and `Invoice` — **`SCR: N/A`** (never create a Subscription Change Request).
- **Trigger:** Recurring payment failure event (`ST-SUB-02`), user retry/card update, or 30-day timer expiry.
- **Core Invariant:** Access is restored (`ACTIVE`) **ONLY** when **zero required invoices remain `PAST_DUE`**, and failed access restoration must **never** trigger another charge (`DEC-REC-01`).

---

## 2. Business Rules & Constraints

### Business Rules *(Full catalogue in [Business Rules](../docs/03-process-and-states/business-rules.md))*

- **`BR-AUTH-01` (Authorization):** Only `Workspace Owner` or `Billing Admin` may retry payment or open processor-hosted payment-method update.
- **`BR-ELIG-01` (Block Plan Changes):** While `PAST_DUE` or `RESTRICTED`, new upgrade/downgrade SCRs are blocked.
- **`BR-GRACE-01` (Fixed 30-Day Grace Period):** Recurring payment failure starts a fixed **30-day / 720-hour** Grace Period (`DEC-GRACE-01`). Normal access continues, and failed retries **never reset** the 720-hour timer.
- **`BR-REC-01` (Restrict & Restore):** After 30 days with a required invoice still unpaid, move Subscription to `RESTRICTED` (read-only, zero data deletion). After all required invoices are paid, set Subscription to `ACTIVE` and restore full access without an extra fee.

### Constraints *(Canonical list in [Scope & Metrics](../docs/01-business-context/scope-and-metrics.md#2-constraints--platform))*

- **`CON-INT-01` (Security / Boundary):** Payment Processor owns card updates (`REC-02` is processor-hosted); ApproveFlow receives only a `payment_method_reference_id` and verified webhooks (`DEC-BOUNDARY-01`).
- **`CON-PLAT-01` (Platform):** Desktop Web only.

---

## 3. Visual Flow & State (Inline)

### 3.1 Sequence Flow (`SD-02` — Recovery & Access Restoration)

![SD-02 Payment Recovery & Access Restoration](../docs/assets/sequence-diagrams/sd-02-payment-recovery-access-restoration.png)

> **Focus (`US-06`):** Hosted card update (`POST /payment-method-sessions` boundary) → `API-04` (`INITIATED`) → Webhook `API-05` → check `required_invoices_paid` → restore full access or retry restoration without charging again · [Open SD-02 in Figma](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?node-id=123-2132&t=Ogx3OqmR8xs8fu0S-1)

### 3.2 Subscription Lifecycle (`ST-SUB-02` → `ST-SUB-05`) & UI States (`REC-01`–`REC-04`)

![Subscription Lifecycle](../docs/assets/state-machines/state-subscription-lifecycle.png)

> **Focus (`US-06`):** `ACTIVE` → (`ST-SUB-02`) `PAST_DUE` [30d/720h Grace] → (`ST-SUB-03`) `ACTIVE` OR (`ST-SUB-04`) `RESTRICTED` → (`ST-SUB-05`) `ACTIVE` · [Open Subscription Lifecycle in Figma](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?node-id=5-2&t=Ogx3OqmR8xs8fu0S-1)

<details>
<summary>Show more: Journey 3 UI States (REC-01 through REC-04)</summary>

![Journey 3 UI States](../docs/assets/ui-states/journey-03-ui-states.png)

> **Focus (`US-06`):** `REC-01.S01–S03` (Grace Period) · `REC-02.S01–S05` (Hosted Card Update) · `REC-03.S01–S03` (Retry) · `REC-04.S01–S04` (Restricted & Restoration) · [Open Journey 3 UI States in Figma](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?node-id=72-709&t=UwqJePsRSfPWZZcj-1)

</details>

---

## 4. Functional Specs (`Trigger → Condition → Action`)

| ID | Functional Requirement | Logic (`IF / THEN`) | Trace |
| --- | --- | --- | --- |
| **`FR-REC-01`** | After verified recurring-payment failure, the system shall set the required invoice and Subscription to `PAST_DUE` and start a fixed 30-day Grace Period (720 hours). | • **IF** Billing System detects recurring payment failure<br><br>• **THEN** mark invoice `PAST_DUE`, move Subscription to `PAST_DUE` (`ST-SUB-02`), store `grace_expires_at = +720h`, and notify Billing Admin | `BR-GRACE-01` · `ST-SUB-02` |
| **`FR-REC-02`** | During the Grace Period, the system shall retain normal workspace access, display payment status and the recovery deadline, and block new plan-change requests. | • **IF** `Subscription == PAST_DUE` AND `now < grace_expires_at`<br><br>• **THEN** keep normal read/write access, show countdown (`REC-01.S02`), and block `API-02`/`API-03` plan changes (`BR-ELIG-01`) | `SB-REC-02` · `BR-ELIG-01` |
| **`FR-REC-03`** | The system shall allow a Billing Admin to initiate a processor-hosted payment-method update or payment retry; ApproveFlow shall not collect raw payment credentials. | • **IF** user updates card → open processor-hosted `REC-02` (never touch raw PAN/CVV, `CON-INT-01`)<br><br>• **IF** user retries payment → call `API-04` (`INITIATED` attempt with `idempotency_key`) and show `REC-03.S01` | `CON-INT-01` · `API-04` |
| **`FR-REC-04`** | When all required invoices are paid within the Grace Period, the system shall cancel the restriction timer, clear the warning and return the Subscription to `ACTIVE`. | • **IF** webhook `API-05` confirms `SUCCESS` AND zero required invoices remain `PAST_DUE`<br><br>• **THEN** cancel restriction timer, clear warning, and move Subscription to `ACTIVE` (`ST-SUB-03`, `REC-03.S02`) | `SB-REC-03` · `ST-SUB-03` · `API-05` |
| **`FR-REC-05`** *(Async)* | If any required invoice remains unpaid after 30 days (720 hours), the system shall move the Subscription to `RESTRICTED`, apply read-only access and preserve all data. | • **IF** `now >= grace_expires_at` AND at least 1 required invoice remains `PAST_DUE`<br><br>• **THEN** move Subscription to `RESTRICTED` (`ST-SUB-04`), call Access Service for read-only enforcement (`REC-04.S01`), and preserve 100% of data | `SB-REC-04` · `ST-SUB-04` |
| **`FR-REC-06`** | After all required invoices are paid following restriction, the system shall set the Subscription to `ACTIVE` and automatically restore full access without an additional fee. | • **IF** `Subscription == RESTRICTED` AND all required invoices are paid (`required_invoices_paid = TRUE`)<br><br>• **THEN** set Subscription to `ACTIVE` (`ST-SUB-05`), restore full read/write access (`REC-04.S03`), and retry restoration without recharging if Access Service fails (`EX-REC-03`) | `SB-REC-05/06` · `ST-SUB-05` |

---

## 5. Contextual NFRs, Failure Modes & Open Decisions

> [!WARNING]
> **Critical Technical Rules & Open Decisions**
> - **Grace Period Immutability (`BR-GRACE-01`):** Failed payment retries or card updates **never** reset or extend the original 30-day (720-hour) `grace_expires_at` deadline.
> - **Check Business vs Access State Separately:** `RESTRICTED` with writable access (`EX-REC-02`) and `ACTIVE` with read-only access (`EX-REC-03`) are both `P1 (CRITICAL)` mismatches.
> - **Restriction / Restoration Recovery (`OPEN-OPS-02`, `OPEN-OPS-03`):** Retry restoration without charging again. *Proposed values (restriction retry every 15m up to 5 times; restoration P1 target < 15m; paging routing) are **OPEN DECISION — not approved**, so do not hardcode them.*

| Failure Mode | Severity | Safe State & Recovery |
| --- | --- | --- |
| Recovery payment retry fails (`EX-REC-01`) | `P3 (CONTAINED)` | Keep invoice & Subscription `PAST_DUE` (or `RESTRICTED` if expired); **do not** reset `grace_expires_at` (`REC-03.S03`). |
| Older `PAST_DUE` invoice still unpaid after paying 1 invoice | `P3 (CONTAINED)` | Keep `PAST_DUE` / `RESTRICTED`; prompt user to settle all remaining required invoices (`SD-02`). |
| 30-day timer expires but Access Service fails to apply read-only (`EX-REC-02`) | `P1 (CRITICAL)` | Keep business state `RESTRICTED`; retry enforcement and alert Platform Ops/Security (`OPEN-OPS-02`). |
| Payment recovered (`ACTIVE`) but Access Service fails to restore (`EX-REC-03`) | `P1 (CRITICAL)` | Keep `ACTIVE` and paid result; retry restoration without charging again; show `REC-04.S04` with manual `Retry Access Restoration` + Support escalation. |

---

## 6. Data & API Contract

| Layer | Contract Summary (Full details in `../docs/05-data-and-integration/`) |
| --- | --- |
| **Retry Payment (`API-04`)** | `POST /invoices/{invoice_id}/payment-attempts`<br>• **Input:** `payment_method_reference_id`, `idempotency_key`<br>• **Output (`201 Created`):** `payment_attempt_id`, `status = INITIATED`<br>• **Errors:** `400 SUB_PAYMENT_METHOD_INVALID`, `401`, `403`, `409 SUB_INVOICE_NOT_PAYABLE`, `409 SUB_PAYMENT_IN_PROGRESS`, `409 SUB_IDEMPOTENCY_CONFLICT`, `500 SUB_PAYMENT_PROCESSOR_UNAVAILABLE` |
| **Webhook (`API-05`)** | `POST /webhooks/payment-results` · Validates signature, deduplicates via `idempotency_key` (`200 DUPLICATE_CALLBACK`), reconciles all required invoices. |
| **DB State** | `subscription.status`: `ACTIVE` ↔ `PAST_DUE` → `RESTRICTED` → `ACTIVE`. `payment_attempt`: `INITIATED` → `SUCCESS` \| `FAILED`. `SCR: N/A`. |
| **SQL Guards** | [`SQL-05`](../docs/05-data-and-integration/sql-invariants.md) (`provider_transaction_id` unique) · [`SQL-06`](../docs/05-data-and-integration/sql-invariants.md) (`ACTIVE` subscription has zero `PAST_DUE` invoices) · [`SQL-07`](../docs/05-data-and-integration/sql-invariants.md) (`RESTRICTED` requires expired unpaid invoice). |

---

## 7. Acceptance Criteria & UAT Checklist

> **Source:** Full Given–When–Then steps (`AC-REC-06.1–06.9`) live in Jira [`SUB-9`](https://mindyworkflows.atlassian.net/browse/SUB-9). The checklist below anchors to verified UAT scenarios and database guards in `../docs/`.

- [ ] **`UAT-08` (In-Grace Recovery):** Overdue workspace (`< 720h`) keeps normal access, blocks plan changes, allows hosted card update (`REC-02`) and retry (`API-04`), and returns to `ACTIVE` once all required invoices are paid (`SQL-06` = `0 rows`).
- [ ] **`UAT-09` (Expiry Restriction & Post-Restriction Restore):** At/after 30 days (`720h`) with unpaid required invoice → workspace becomes `RESTRICTED` (read-only, zero data loss, `SQL-07` = `0 rows`); paying all required invoices restores `ACTIVE` + Full Access without charging again (`SQL-05` = `0 rows`, `SQL-06` = `0 rows`).
- [ ] **Grace Immutability (`BR-GRACE-01`):** Failed payment retry during Grace Period keeps original `grace_expires_at` unchanged.
- [ ] **Role & Security Guards:** Raw card data never enters ApproveFlow (`CON-INT-01`); unauthorized member receives `403 SUB_ACCESS_FORBIDDEN`.
