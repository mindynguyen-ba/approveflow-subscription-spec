# SPEC-US-05 — Cancel Scheduled Downgrade

> **Derived Execution View (1-View Spec Card)** — Built for Developers and QA to scan in 60 seconds.  
> **Source of Truth:** [User Stories](../docs/04-specifications/user-stories.md) · [Functional Requirements](../docs/04-specifications/functional-requirements.md) · [Business Rules](../docs/03-process-and-states/business-rules.md) · [Scope & Constraints](../docs/01-business-context/scope-and-metrics.md) · [Main Cockpit](../docs/02-requirements-map/main-cockpit.md)

---

## TL;DR — Spec Summary

| Field | Specification |
| --- | --- |
| **Spec ID & Jira** | `SPEC-US-05` · Jira [`SUB-8`](https://mindyworkflows.atlassian.net/browse/SUB-8) (`Epic: SUB-2`) |
| **External Links** | [Confluence FR (`229429`)](https://mindyworkflows.atlassian.net/wiki/spaces/~712020023d2d45822847ceae0a13314552bb4b/pages/229429) · [Confluence Rules (`98325`)](https://mindyworkflows.atlassian.net/wiki/spaces/~712020023d2d45822847ceae0a13314552bb4b/pages/98325) · [Confluence API/SQL (`229453`)](https://mindyworkflows.atlassian.net/wiki/spaces/~712020023d2d45822847ceae0a13314552bb4b/pages/229453) · [Figma Canvas](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?m=auto&t=QUePBz10uS19CFF2-6) |
| **Status** | `BASELINED — SIMULATION` (API/SQL/UAT: `DESIGNED — NOT EXECUTED`) |
| **Canonical Slices** | [`SL-DOWN-03`](../docs/02-requirements-map/main-cockpit.md) (Cancel scheduled downgrade) |
| **Primary Endpoints** | `API-03` `POST /change-requests/{change_request_id}/cancel` |
| **Affected Entities** | `subscription_change_request` (`SCR`), scheduled execution job |
| **Critical Guards** | Pre-effective-date deadline (`BR-DOWN-01`) · Terminal `CANCELLED` (`ST-CR-02`) · Zero post-cancel execution (`SQL-08`) |

---

## 1. Context & Goal

- **Actor:** `Workspace Owner` or `Billing Admin`.
- **Precondition & Boundary:** Workspace has an open Downgrade SCR in `SCHEDULED` state, and the current timestamp is strictly **before** `effective_at`.
- **Trigger:** User clicks `Cancel downgrade` on the `DNG-03` scheduled banner and confirms in the modal.
- **Core Invariant:** Cancellation atomically moves the SCR to terminal `CANCELLED`, stops the scheduled job from ever running, retains the current plan, and frees the workspace to submit a new SCR (`BR-CHANGE-02`).

---

## 2. Business Rules & Constraints

### Business Rules *(Full catalogue in [Business Rules](../docs/03-process-and-states/business-rules.md))*

- **`BR-AUTH-01` (Authorization):** Only `Workspace Owner` or `Billing Admin` may cancel a scheduled downgrade.
- **`BR-DOWN-01` (Cancellation Window):** A scheduled downgrade may be cancelled at any time **before** `effective_at` (while `SCR = SCHEDULED`).
- **`BR-CHANGE-02` (Release SCR Slot):** Moving SCR to terminal `CANCELLED` frees the workspace to create a new eligible SCR. *(Note: an immediate upgrade also supersedes a scheduled downgrade after explicit confirmation).*

### Constraints *(Canonical list in [Scope & Metrics](../docs/01-business-context/scope-and-metrics.md#2-constraints--platform))*

- **`CON-PLAT-01` (Platform):** Desktop Web only.
- **`CON-SCOPE-01` (Billing Cycle):** Monthly billing only.

---

## 3. Visual Flow & State (Inline)

### 3.1 Sequence Flow (`SD-03` — Cancellation Branch)

![SD-03 Scheduled Downgrade Lifecycle & Execution](../docs/assets/sequence-diagrams/sd-03-scheduled-downgrade-execution.png)

> **Focus (`US-05`):** Upper branch of `SD-03` only — `POST /change-requests/{id}/cancel` before `effective_at` → de-schedule job → `CANCELLED` (retain audit history) · [Open SD-03 in Figma](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?node-id=385-2201&t=Ogx3OqmR8xs8fu0S-1)

### 3.2 SCR Lifecycle (`ST-CR-02`) & UI States (`DNG-03.S01–S03`)

![SCR State Lifecycle](../docs/assets/state-machines/state-change-request-lifecycle.png)

> **Focus (`US-05`):** `Scheduled → Cancelled` (`ST-CR-02`: *"Cancel requested [before effective date] / retain current plan"*) · [Open SCR Lifecycle in Figma](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?node-id=12-219&t=UwqJePsRSfPWZZcj-1)

<details>
<summary>Show more: Journey 2 UI States (DNG-03.S01 Scheduled → S02 Cancel Confirmation → S03 Cancelled)</summary>

![Journey 2 UI States](../docs/assets/ui-states/journey-02-ui-states.png)

> **Focus (`US-05`):** Bottom band — `DNG-03.S01 Scheduled` → `DNG-03.S02 Cancel Confirmation` → `DNG-03.S03 Cancelled` · [Open Journey 2 UI States in Figma](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?node-id=72-731&t=UwqJePsRSfPWZZcj-1)

</details>

---

## 4. Functional Specs (`Trigger → Condition → Action`)

| ID | Functional Requirement | Logic (`IF / THEN`) | Trace |
| --- | --- | --- | --- |
| **`FR-DOWN-08`** | The system shall display the cancel action only when the SCR is `SCHEDULED` and the current time is before its Effective Date. | • **IF** `SCR.status == 'SCHEDULED'` AND `now < effective_at` AND user passes `BR-AUTH-01` (Owner/Billing Admin)<br><br>• **THEN** show `Cancel downgrade` on `DNG-03.S01` and open `DNG-03.S02` confirmation modal when clicked | `BR-AUTH-01` · `BR-DOWN-01` |
| **`FR-DOWN-09`** | On confirmed cancellation, the system shall de-schedule the execution job and move the SCR to terminal state `CANCELLED`. | • **IF** user confirms cancellation via `API-03` before `effective_at`<br><br>• **THEN** de-schedule the execution job, set `SCR = CANCELLED` (`ST-CR-02`), and keep audit history | `SB-DOWN-04` · `ST-CR-02` · `API-03` |
| **`FR-DOWN-10`** | The system shall prevent Effective-Date execution of a cancelled downgrade and release the workspace to create a new eligible SCR. | • **IF** `SCR == CANCELLED`<br><br>• **THEN** cycle-end scheduler must skip/ignore it and `SQL-02` allows creating a new SCR (`BR-CHANGE-02`) | `BR-CHANGE-02` · `ST-CR-02` |
| **`FR-DOWN-11`** | The system shall retain the current plan and entitlements and notify the user that cancellation succeeded. | • **IF** cancellation succeeds (`200 OK`)<br><br>• **THEN** keep current plan/entitlements active, show `DNG-03.S03 Cancelled`, and send cancellation notification (`FR-NOT-01`) | `SB-DOWN-04` · `FR-NOT-01` |

---

## 5. Contextual NFRs, Failure Modes & Open Decisions

> [!WARNING]
> **Critical Race Condition Guard (`ST-CR-02`)**
> - **Boundary Race (`now >= effective_at`):** If a user clicks cancel at the exact moment the cycle-end job has already started or passed `effective_at`, the backend must reject cancellation with `409 SUB_CANCELLATION_DEADLINE_PASSED` (or `409 SUB_CHANGE_STATE_INVALID`) and refresh the latest status.
> - **Audit Trail (`FR-AUD-01`):** Never hard-delete a cancelled SCR; keep the record in `CANCELLED` state for auditability.

| Failure Mode | Severity | Safe State & Recovery |
| --- | --- | --- |
| User clicks cancel after `effective_at` or after execution started | `P3 (CONTAINED)` | Reject with `409 SUB_CANCELLATION_DEADLINE_PASSED` / `SUB_CHANGE_STATE_INVALID`; refresh UI to show actual execution status. |
| User clicks cancel twice (double-click) | `P3 (CONTAINED)` | Second request sees `CANCELLED` and returns safe idempotent/state response without mutating Subscription. |
| Unauthorized member calls cancel API | `P3 (CONTAINED)` | Reject with `403 SUB_ACCESS_FORBIDDEN`. |

---

## 6. Data & API Contract

| Layer | Contract Summary (Full details in `../docs/05-data-and-integration/`) |
| --- | --- |
| **Cancel SCR (`API-03`)** | `POST /change-requests/{change_request_id}/cancel`<br>• **Input:** `reason` (optional)<br>• **Output (`200 OK`):** `change_request_id`, `status = CANCELLED`<br>• **Errors:** `401 AUTH_SESSION_REQUIRED`, `403 SUB_ACCESS_FORBIDDEN`, `409 SUB_CHANGE_STATE_INVALID`, `409 SUB_CANCELLATION_DEADLINE_PASSED` |
| **DB State** | `subscription_change_request.status`: `SCHEDULED` → `CANCELLED` (terminal). `subscription` remains unchanged. |
| **SQL Guards** | [`SQL-02`](../docs/05-data-and-integration/sql-invariants.md) (slot freed) · [`SQL-08`](../docs/05-data-and-integration/sql-invariants.md) (no early/invalid downgrade execution; note: `SQL-08` audit limitation noted in `sql-invariants.md`). |

---

## 7. Acceptance Criteria & UAT Checklist

> **Source:** Full Given–When–Then steps (`AC-DOWN-05.1–05.5`) live in Jira [`SUB-8`](https://mindyworkflows.atlassian.net/browse/SUB-8). The checklist below anchors to verified UAT scenarios and contracts in `../docs/`.

- [ ] **`UAT-06` (Cancel Before Effective Date):** Authorized user cancels a `SCHEDULED` downgrade before `effective_at` → SCR becomes `CANCELLED` (`DNG-03.S03`), current plan stays active, and no downgrade runs at cycle end.
- [ ] **Late Cancellation Guard (`BR-DOWN-01`):** Cancel attempt at/after `effective_at` is rejected with `409 SUB_CANCELLATION_DEADLINE_PASSED`.
- [ ] **Slot Release (`BR-CHANGE-02`):** After `CANCELLED`, workspace can immediately create a new eligible upgrade or downgrade SCR.
- [ ] **Role Guard (`API-03`):** Regular member calling cancel receives `403 SUB_ACCESS_FORBIDDEN`.
