# SPEC-US-03 — Confirm Upgrade, Process Payment & Activate Entitlement

> **Derived Execution View (1-View Spec Card)** — Built for Developers and QA to scan in 60 seconds.  
> **Source of Truth:** [User Stories](../docs/04-specifications/user-stories.md) · [Functional Requirements](../docs/04-specifications/functional-requirements.md) · [Business Rules](../docs/03-process-and-states/business-rules.md) · [Scope & Constraints](../docs/01-business-context/scope-and-metrics.md) · [Main Cockpit](../docs/02-requirements-map/main-cockpit.md)

---

## TL;DR — Spec Summary

| Field | Specification |
| --- | --- |
| **Spec ID & Jira** | `SPEC-US-03` · Jira [`SUB-6`](https://mindyworkflows.atlassian.net/browse/SUB-6) (`Epic: SUB-1`) |
| **External Links** | [Confluence FR (`229429`)](https://mindyworkflows.atlassian.net/wiki/spaces/~712020023d2d45822847ceae0a13314552bb4b/pages/229429) · [Confluence Rules (`98325`)](https://mindyworkflows.atlassian.net/wiki/spaces/~712020023d2d45822847ceae0a13314552bb4b/pages/98325) · [Confluence API/SQL (`229453`)](https://mindyworkflows.atlassian.net/wiki/spaces/~712020023d2d45822847ceae0a13314552bb4b/pages/229453) · [Figma Canvas](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?m=auto&t=QUePBz10uS19CFF2-6) |
| **Status** | `BASELINED — SIMULATION` (API/SQL/UAT: `DESIGNED — NOT EXECUTED`) |
| **Canonical Slices** | [`SL-UPG-03`](../docs/02-requirements-map/main-cockpit.md) (Complete paid upgrade) · [`SL-UPG-04`](../docs/02-requirements-map/main-cockpit.md) (Recover payment or activation failure) |
| **Primary Endpoints** | `API-03` `POST /subscriptions/{subscription_id}/change-requests` · `API-05` `POST /webhooks/payment-results` · `API-06` (View SCR Status) |
| **Affected Entities** | `subscription_change_request` (`SCR`), `payment_attempt`, `entitlement_activation`, `subscription` |
| **Critical Guards** | Idempotency (`SQL-02`, `SQL-05`) · No double charge (`DEC-UPG-02`) · Open ops thresholds (`OPEN-OPS-01`, `OPEN-CR-02`) |

---

## 1. Context & Goal

- **Actor:** `Workspace Owner` or `Billing Admin`.
- **Precondition & Boundary:** The user has a valid 15-minute quote from `US-02` (`Draft / In-Memory`, no SCR saved yet). No `PAST_DUE` invoice or other open SCR exists.
- **Trigger:** The user clicks confirm and pay on `UPG-02 Upgrade Preview`.
- **Core Invariant:** An upgrade becomes `APPLIED` **ONLY** when **Payment = `SUCCESS` AND Entitlement Activation = `SUCCEEDED`** (`DEC-UPG-01`). Payment success alone never changes the active plan.

---

## 2. Business Rules & Constraints

### Business Rules *(Full Decision Tables `DT-UPG-01..05` in [Business Rules](../docs/03-process-and-states/business-rules.md))*

- **`BR-AUTH-01` (Authorization):** Only `Workspace Owner` or `Billing Admin` can confirm a plan upgrade.
- **`BR-ELIG-01` (Eligibility):** Block upgrade if any required invoice is `PAST_DUE`.
- **`BR-CHANGE-02` (One Open SCR & Safe Retry):** Max 1 non-terminal SCR per workspace; payment or activation retry must reuse the same SCR without a second charge.
- **`BR-UPG-01` (Completion Rule):** An upgrade moves to `APPLIED` only after verified payment success and successful entitlement activation.

### Constraints *(Canonical list in [Scope & Metrics](../docs/01-business-context/scope-and-metrics.md#2-constraints--platform))*

- **`CON-INT-01` (Security / Boundary):** Payment Processor owns transactions and payment-method data; ApproveFlow uses hosted checkout pages and never collects or stores raw card numbers (`DEC-BOUNDARY-01`).
- **`CON-PLAT-01` (Platform):** Desktop Web only (no mobile-specific layout or testing).
- **`CON-SCOPE-01` (Billing Cycle):** Monthly billing and monthly plan changes only (`DEC-SCOPE-01`).
- **`CON-COMM-01` (Currency & Tax):** Prices are in VND and catalogue prices exclude VAT.

---

## 3. Visual Flow & State (Inline)

### 3.1 Sequence Flow (`SD-01` — Payment & Activation Flow)

![SD-01 Upgrade Payment & Activation](../docs/assets/sequence-diagrams/sd-01-upgrade-payment-activation.png)

> **Focus (`US-03`):** `API-03` (`PAYMENT_PENDING`) → Hosted Checkout → Webhook `API-05` → Entitlement Activation (`APPLIED` / `ACTIVATION_FAILED`) + `API-06` UI polling · [Open SD-01 in Figma](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?node-id=123-2029&t=Ogx3OqmR8xs8fu0S-1)

### 3.2 SCR Lifecycle (`ST-CR-05` → `ST-CR-11`) & UI States (`UPG-03.S01–S05`)

![SCR State Lifecycle](../docs/assets/state-machines/state-change-request-lifecycle.png)

> **Focus (`US-03`):** `PAYMENT_PENDING` ↔ `PAYMENT_FAILED` → `ACTIVATION_PENDING` → `ACTIVATION_FAILED` → `APPLIED` *(ignore `SCHEDULED` / `CANCELLED`)* · [Open SCR Lifecycle in Figma](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?node-id=12-219&t=UwqJePsRSfPWZZcj-1)

<details>
<summary>Show more: Journey 1 UI States (UPG-03.S01–S05)</summary>

![Journey 1 UI States](../docs/assets/ui-states/journey-01-ui-states.png)

> **Focus (`US-03`):** `UPG-03.S01 Payment Pending` · `S02 Payment Failed` · `S03 Activation Pending` · `S04 Upgrade Applied` · `S05 Activation Failed` · [Open Journey 1 UI States in Figma](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?node-id=68-1527&t=UwqJePsRSfPWZZcj-1)

</details>

---

## 4. Functional Specs (`Trigger → Condition → Action`)

| ID | Functional Requirement | Logic (`IF / THEN`) | Trace |
| --- | --- | --- | --- |
| **`FR-UPG-06`** | On explicit confirmation of a valid quote, the system shall create one Upgrade SCR in `PAYMENT_PENDING` and initiate the processor-hosted payment flow. | • **IF** the user confirms a valid `preview_id` (`< 15m`) and passes `BR-AUTH-01` (Owner/Billing Admin only), `BR-ELIG-01` (no `PAST_DUE` invoice), and `BR-CHANGE-02` (no other open SCR)<br><br>• **THEN** save **1 Upgrade SCR** in `PAYMENT_PENDING` (`ST-CR-05`) and return `payment_session_url` to open processor-hosted checkout (`UPG-03.S01`)<br><br>• **THEN (UI)** after redirect back, poll SCR status via `API-06` *(route/interval deferred to OpenAPI)* | `SB-UPG-03` · `ST-CR-05` · `API-03` · `API-06` |
| **`FR-UPG-07`** | The system shall accept payment outcomes only from verified Payment Processor callbacks and shall deduplicate them using the idempotency key. | • **IF** `API-05` (Payment Callback) receives a server-to-server webhook with a valid signature and matching `payment_attempt_id`, `amount`, and `currency`<br><br>• **THEN** process the result once using `idempotency_key`<br><br>• **IF** the same callback arrives again → return `200 DUPLICATE_CALLBACK` (no state change, no second charge) | `QG-01` · `EX-UPG-04` · `API-05` |
| **`FR-UPG-08`** | When payment fails, the system shall retain the current plan, move the SCR to `PAYMENT_FAILED` and allow retry on the same SCR. | • **IF** the callback reports `PaymentAttempt = FAILED`<br><br>• **THEN** keep the current plan, move SCR to `PAYMENT_FAILED` (`ST-CR-06`), and allow retry on the **same SCR** (`UPG-03.S02` → `PAYMENT_PENDING`, `ST-CR-11`) by creating a **new `payment_attempt`** with a **new `idempotency_key`** | `SB-UPG-04` · `EX-UPG-01` |
| **`FR-UPG-09`** | When payment succeeds, the system shall record the successful Payment Attempt, move the SCR to `ACTIVATION_PENDING` and request target-plan entitlement activation. | • **IF** the callback reports `PaymentAttempt = SUCCESS`<br><br>• **THEN** save the successful payment, move SCR to `ACTIVATION_PENDING` (`ST-CR-07`, `UPG-03.S03`), and call the Entitlement Service to turn on the new plan limits | `SB-UPG-05` · `ST-CR-07` |
| **`FR-UPG-10`** | The system shall move the SCR to `APPLIED` only after successful entitlement activation. If activation fails, it shall move to `ACTIVATION_FAILED`, retry activation on the same SCR and never charge again. | • **IF** Entitlement Activation = `SUCCEEDED` → move SCR to `APPLIED` (`ST-CR-08`, `UPG-03.S04`) and update the active plan<br><br>• **IF** Entitlement Activation = `FAILED` or times out → keep the paid result, move SCR to `ACTIVATION_FAILED` (`ST-CR-09`, `UPG-03.S05`), and allow auto or manual activation retry on the same SCR (`ST-CR-10`) **without charging again** | `SB-UPG-06/07` · `DEC-UPG-02` · `EX-UPG-03` |

---

## 5. Contextual NFRs, Failure Modes & Open Decisions

> [!WARNING]
> **Critical Technical Rules & Open Decisions**
> - **Security (`CON-INT-01`):** Never store raw card numbers in ApproveFlow. Every `API-05` webhook must pass signature verification (`401 PAYMENT_CALLBACK_SIGNATURE_INVALID` if invalid).
> - **Idempotency (`BR-CHANGE-02`):** Same `idempotency_key` + same input → return the original result; same key + different input → `409 SUB_IDEMPOTENCY_CONFLICT`.
> - **Payment Unknown (`EX-UPG-02` — `OPEN-OPS-01`):** If no callback arrives, keep SCR in `PAYMENT_PENDING` and do not upgrade the plan. *Proposed values (120s timeout / check every 5m / max 3 tries) are still **OPEN DECISION — not approved**, so do not hardcode them.*
> - **Activation Recovery (`EX-UPG-03` — `OPEN-CR-02`):** Activation retries must never charge the customer again. *Proposed values (10s timeout / backoff 5s-30s-2m / 3 tries / DLQ) are still **OPEN DECISION — not approved**.*

| Failure Mode | Severity | Safe State & Recovery |
| --- | --- | --- |
| Double-click `Confirm & Pay` or duplicate webhook | `P3 (CONTAINED)` | `API-03` / `API-05` block duplicates using `idempotency_key` and `provider_transaction_id` (`SQL-05`). |
| User closes browser right after paying on hosted checkout | `P3 (CONTAINED)` | `API-05` webhook runs server-to-server, so activation still finishes and the user sees the new plan when they return. |
| Payment Processor returns `FAILED` | `P3 (CONTAINED)` | Current plan stays active; SCR moves to `PAYMENT_FAILED`; user can retry on the same SCR with a new `payment_attempt` (`EX-UPG-01`). |
| Payment `SUCCESS` but Activation `FAILED` / timeout | `P1 (CRITICAL)` | SCR moves to `ACTIVATION_FAILED`; no second charge; auto-retry worker, manual `Retry Activation`, or Platform Ops handles recovery (`EX-UPG-03`). |
| Quote expired (> 15m) before confirmation | `P3 (CONTAINED)` | Return `409 SUB_PREVIEW_EXPIRED` and ask the user to refresh the quote in `US-02`. |

---

## 6. Data & API Contract

| Layer | Contract Summary (Full details in `../docs/05-data-and-integration/`) |
| --- | --- |
| **Create SCR (`API-03`)** | `POST /subscriptions/{subscription_id}/change-requests`<br>• **Input:** `preview_id`, `idempotency_key`<br>• **Output (`201 Created`):** `change_request_id`, `status = PAYMENT_PENDING`, `payment_session_url`<br>• **Errors:** `401`, `403`, `409 SUB_CHANGE_REQUEST_CONFLICT`, `409 SUB_PREVIEW_EXPIRED`, `409 SUB_IDEMPOTENCY_CONFLICT` |
| **Webhook (`API-05`)** | `POST /webhooks/payment-results`<br>• **Input:** `event_id`, `provider_transaction_id`, `payment_attempt_id`, `invoice_id`, `result`, `amount`, `currency`, `occurred_at`<br>• **Output:** `200 OK` (including `DUPLICATE_CALLBACK` idempotent success)<br>• **Errors:** `401`, `404`, `422 PAYMENT_RESULT_MISMATCH`, `500` |
| **Status Polling (`API-06`)** | View SCR Status — used by UI to poll async progress on `UPG-03` *(route and interval deferred to OpenAPI)*. |
| **DB State** | `subscription_change_request.status`: `PAYMENT_PENDING` → `PAYMENT_FAILED` \| `ACTIVATION_PENDING` → `ACTIVATION_FAILED` \| `APPLIED`. |
| **SQL Guards** | [`SQL-02`](../docs/05-data-and-integration/sql-invariants.md) (1 open SCR per subscription) · [`SQL-03`](../docs/05-data-and-integration/sql-invariants.md) (`APPLIED` requires `entitlement_activation = APPLIED`) · [`SQL-04`](../docs/05-data-and-integration/sql-invariants.md) (`PAYMENT_FAILED` never changes `current_plan_id`) · [`SQL-05`](../docs/05-data-and-integration/sql-invariants.md) (`provider_transaction_id` must be unique). |

---

## 7. Acceptance Criteria & UAT Checklist

> **Source:** Full Given–When–Then steps (`AC-UPG-03.1–03.6`) live in Jira [`SUB-6`](https://mindyworkflows.atlassian.net/browse/SUB-6). Each item below links the Jira AC to its matching UAT scenario and database guard in `../docs/`.

### Story Acceptance Criteria (Jira `SUB-6`)

- [ ] **`AC-UPG-03.1` / `UAT-03`:** A failed payment moves the SCR to `PAYMENT_FAILED`, keeps the current plan unchanged, and lets the user retry on the same SCR (`PAYMENT_PENDING`) with a new `payment_attempt` (`SQL-04` = `0 rows`).
- [ ] **`AC-UPG-03.2`:** A successful payment marks `payment_attempt = SUCCESS` and creates an Entitlement Activation in `Pending` (`SCR = ACTIVATION_PENDING`); the SCR is **not** `APPLIED` yet.
- [ ] **`AC-UPG-03.3` / `UAT-02`:** The SCR moves to `APPLIED` **only after** target-plan entitlements succeed (`SQL-03` = `0 rows`).
- [ ] **`AC-UPG-03.4` / `UAT-04`:** If activation fails, payment remains successful, SCR moves to `ACTIVATION_FAILED`, current plan stays unchanged, and recovery runs **without charging again** (`SQL-03` = `0 rows`).
- [ ] **`AC-UPG-03.5` / `UAT-02`:** Duplicate submissions or duplicate callbacks do not create duplicate charges or duplicate activations (`SQL-05` = `0 rows`).
- [ ] **`AC-UPG-03.6`:** The UI displays payment, activation, and final SCR outcomes separately: `Payment Pending`, `Payment Failed`, `Activation Pending`, `Activation Failed`, and `Applied` (`UPG-03.S01–S05`).

### Engineering & Security Checks *(From `SD-01` & `API-03`)*

- [ ] **Browser Drop (`SD-01` / `API-05`):** User closes the browser tab after paying on hosted checkout → server-to-server webhook `API-05` still completes activation and updates the workspace plan.
- [ ] **Role Guard (`API-03` / `BR-AUTH-01`):** A regular member calling `API-03` is blocked with `403 SUB_ACCESS_FORBIDDEN`.
