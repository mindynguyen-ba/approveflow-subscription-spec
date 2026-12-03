# SPEC-US-04 — Validate Usage, Schedule & Execute Downgrade

> **Derived Execution View (1-View Spec Card)** — Built for Developers and QA to scan in 60 seconds.  
> **Source of Truth:** [User Stories](../docs/04-specifications/user-stories.md) · [Functional Requirements](../docs/04-specifications/functional-requirements.md) · [Business Rules](../docs/03-process-and-states/business-rules.md) · [Scope & Constraints](../docs/01-business-context/scope-and-metrics.md) · [Main Cockpit](../docs/02-requirements-map/main-cockpit.md)

---

## TL;DR — Spec Summary

| Field | Specification |
| --- | --- |
| **Spec ID & Jira** | `SPEC-US-04` · Jira [`SUB-7`](https://mindyworkflows.atlassian.net/browse/SUB-7) (`Epic: SUB-2`) |
| **External Links** | [Confluence FR (`229429`)](https://mindyworkflows.atlassian.net/wiki/spaces/~712020023d2d45822847ceae0a13314552bb4b/pages/229429) · [Confluence Rules (`98325`)](https://mindyworkflows.atlassian.net/wiki/spaces/~712020023d2d45822847ceae0a13314552bb4b/pages/98325) · [Confluence API/SQL (`229453`)](https://mindyworkflows.atlassian.net/wiki/spaces/~712020023d2d45822847ceae0a13314552bb4b/pages/229453) · [Figma Canvas](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?m=auto&t=QUePBz10uS19CFF2-6) |
| **Status** | `BASELINED — SIMULATION` (API/SQL/UAT: `DESIGNED — NOT EXECUTED`) |
| **Canonical Slices** | [`SL-DOWN-01`](../docs/02-requirements-map/main-cockpit.md) (Assess impact) · [`SL-DOWN-02`](../docs/02-requirements-map/main-cockpit.md) (Schedule) · [`SL-DOWN-04`](../docs/02-requirements-map/main-cockpit.md) (Background execution) |
| **Primary Endpoints** | `API-02` `POST /subscriptions/{subscription_id}/change-previews` · `API-03` `POST /subscriptions/{subscription_id}/change-requests` · Internal Cycle-End Scheduler |
| **Affected Entities** | `subscription_change_request` (`SCR`), `subscription`, `entitlement_activation`, `usage_snapshot` |
| **Critical Guards** | Soft Enforcement & Zero Data Loss (`BR-DOWN-02`) · Cycle-end execution (`SQL-08`) · 1 open SCR (`SQL-02`) |

---

## 1. Context & Goal

- **Actor:** `Workspace Owner` or `Billing Admin` (for scheduling); Background Scheduler (for execution at `effective_at`).
- **Precondition & Boundary:** User selects a lower-rank plan (`Target Rank < Current Rank`). No `PAST_DUE` invoice or other open SCR exists.
- **Trigger:** User starts downgrade impact review on `DNG-02`, then confirms schedule; later, the billing cycle ends (`effective_at`).
- **Core Invariant:** Downgrade **never deletes customer data** (`DEC-DATA-01`) and **never takes effect before `effective_at`** (`BR-DOWN-01`). Over-quota workspaces may still schedule under **Soft Enforcement**.

---

## 2. Business Rules & Constraints

### Business Rules *(Full Decision Tables `DT-DOWN-01..06` in [Business Rules](../docs/03-process-and-states/business-rules.md))*

- **`BR-AUTH-01` (Authorization):** Only `Workspace Owner` or `Billing Admin` may schedule a downgrade.
- **`BR-CHANGE-01` & `BR-CHANGE-02`:** Target rank must be lower (`Target < Current`), and max 1 non-terminal SCR may exist per workspace.
- **`BR-ELIG-01` (Eligibility):** Block scheduling (and fail execution-time revalidation) if a required invoice is `PAST_DUE` or the workspace is `RESTRICTED`.
- **`BR-DOWN-01` (Cycle-End Effective):** Downgrades apply only at the current billing-cycle end (`effective_at`).
- **`BR-DOWN-02` (Soft Enforcement):** Over-quota workspaces **can** schedule and complete a downgrade. Preserve all existing data; after `effective_at`, block only actions that create usage above the new limit.
- **`BR-ENT-01` (Feature Preservation):** Existing workflows/integrations unsupported by the target plan become paused or read-only — never deleted (`DEC-DOWN-03`).

### Constraints *(Canonical list in [Scope & Metrics](../docs/01-business-context/scope-and-metrics.md#2-constraints--platform))*

- **`CON-SCOPE-01` (Cycle & Refunds):** Monthly billing only; no mid-cycle downgrade or direct refund (`Out of Scope`).
- **`CON-PLAT-01` (Platform):** Desktop Web only.

---

## 3. Visual Flow & State (Inline)

### 3.1 Sequence Flow (`SD-03` — Schedule & Cycle-End Execution)

![SD-03 Scheduled Downgrade Lifecycle & Execution](../docs/assets/sequence-diagrams/sd-03-scheduled-downgrade-execution.png)

> **Focus (`US-04`):** Schedule creation (`API-03` → `SCHEDULED`) and headless cycle-end execution at `effective_at` (Billing revalidation → Entitlement Service → `APPLIED` or `EXECUTION_FAILED`) · [Open SD-03 in Figma](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?node-id=385-2201&t=Ogx3OqmR8xs8fu0S-1)

### 3.2 SCR Lifecycle (`ST-CR-01, 03, 04`) & UI States (`DNG-02`, `DNG-03`)

![SCR State Lifecycle](../docs/assets/state-machines/state-change-request-lifecycle.png)

> **Focus (`US-04`):** Upper branch — `Initial → Scheduled` (`ST-CR-01`) → `Applied` (`ST-CR-04`) or `Execution Failed` (`ST-CR-03`) · [Open SCR Lifecycle in Figma](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?node-id=12-219&t=UwqJePsRSfPWZZcj-1)

<details>
<summary>Show more: Journey 2 UI States (DNG-02.S01–S05 & DNG-03.S01, S04, S05)</summary>

![Journey 2 UI States](../docs/assets/ui-states/journey-02-ui-states.png)

> **Focus (`US-04`):** `DNG-02.S01–S05` (Impact Review & Over-quota Warning) + `DNG-03.S01` (Scheduled), `DNG-03.S04` (Applied), `DNG-03.S05` (Execution Failed) · [Open Journey 2 UI States in Figma](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?node-id=72-723&t=UwqJePsRSfPWZZcj-1)

</details>

---

## 4. Functional Specs (`Trigger → Condition → Action`)

| ID | Functional Requirement | Logic (`IF / THEN`) | Trace |
| --- | --- | --- | --- |
| **`FR-DOWN-01`** | The system shall validate that the target plan has a lower rank than the current plan. | • **IF** `target_plan.rank >= current_plan.rank`<br><br>• **THEN** reject with `400 SUB_TARGET_PLAN_INVALID` (`BR-CHANGE-01`) | `BR-CHANGE-01` · `DT-DOWN-02` |
| **`FR-DOWN-02`** | The system shall verify the user has permission to downgrade and block scheduling when a required invoice is `PAST_DUE` or another non-terminal SCR exists. | • **IF** user lacks `BR-AUTH-01` (Owner/Billing Admin) → `403 SUB_ACCESS_FORBIDDEN`<br><br>• **IF** `PAST_DUE` (`BR-ELIG-01`) or open SCR exists (`BR-CHANGE-02`) → block (`DNG-02.S04`, `409`) | `DT-DOWN-01, 03, 04` |
| **`FR-DOWN-03`** | The system shall compare current usage with the target-plan quotas. | • **IF** user selects lower plan → load `usage_snapshot` and compare against target quotas<br><br>• **IF** usage data is unavailable → show `DNG-02.S05` and disable confirmation (`EX-DOWN-01`) | `BR-DOWN-02` · `EX-DOWN-01` |
| **`FR-DOWN-04`** | The system shall display quotas, features, workflows and integrations affected by the downgrade. | • **IF** impact calculation succeeds (`DNG-02.S02`)<br><br>• **THEN** list all quotas, features, workflows, and integrations that will be reduced or paused (`BR-ENT-01`) | `BR-ENT-01` |
| **`FR-DOWN-05`** | The system shall allow an over-quota workspace to schedule the downgrade with a clear warning. After the Effective Date, Soft Enforcement shall preserve existing data and block only usage-increasing or unsupported actions. | • **IF** current usage exceeds target quota<br><br>• **THEN** show over-quota warning (`DNG-02.S03`), keep Confirm enabled, and enforce Soft Enforcement after `effective_at` (`BR-DOWN-02`, zero data loss) | `BR-DOWN-02` · `DT-DOWN-06` |
| **`FR-DOWN-06`** | On confirmation, the system shall create one SCR in `SCHEDULED`, store its Effective Date and retain the current plan until execution. | • **IF** user confirms schedule via `API-03` (with `idempotency_key`)<br><br>• **THEN** create **1 SCR** in `SCHEDULED` (`ST-CR-01`), store `effective_at`, keep current plan active, and show persistent banner (`DNG-03.S01`) | `SB-DOWN-02` · `ST-CR-01` · `API-03` |
| **`FR-DOWN-07`** *(Async)* | At the Effective Date, the system shall first revalidate eligibility. If revalidation passes, it shall atomically apply the target plan, quota and entitlements and move the SCR to `APPLIED`; otherwise it shall retain the previous effective plan and move the SCR to `EXECUTION_FAILED`. | • **IF** `now >= effective_at` AND Billing revalidation passes (`ACTIVE`, no `PAST_DUE`) → atomically apply lower plan/quotas and move SCR to `APPLIED` (`ST-CR-04`, `DNG-03.S04`)<br><br>• **IF** revalidation fails or activation fails → retain current plan and data, move SCR to terminal `EXECUTION_FAILED` (`ST-CR-03`, `DNG-03.S05`), notify user and alert Ops (`EX-DOWN-02`) | `SB-DOWN-05/06/07` · `ST-CR-03/04` · `EX-DOWN-02` |

---

## 5. Contextual NFRs, Failure Modes & Open Decisions

> [!WARNING]
> **Critical Technical Rules**
> - **Headless Execution (`SD-03`):** Cycle-end execution (`FR-DOWN-07`) runs in a background scheduler and must **not** depend on an active browser session.
> - **No Automatic Retry on `EXECUTION_FAILED`:** In the current baseline, `EXECUTION_FAILED` is **terminal** (`EX-DOWN-02`); Platform Operations handles investigation.
> - **Zero Data Loss (`NFR-DATA-01`):** Neither scheduling nor applying a downgrade may delete existing projects, files, or configurations.

| Failure Mode | Severity | Safe State & Recovery |
| --- | --- | --- |
| Usage/quota data unavailable during impact review | `P2 (MAJOR)` | Do not create SCR; keep current plan; show `DNG-02.S05` with retry (`EX-DOWN-01`). |
| Workspace becomes `PAST_DUE` or `RESTRICTED` before `effective_at` | `P1 (CRITICAL)` | Execution-time revalidation fails; keep current plan and data; move SCR to `EXECUTION_FAILED`; notify user and alert Platform Ops (`EX-DOWN-02`). |
| Duplicate confirm click on schedule | `P3 (CONTAINED)` | `API-03` deduplicates via `idempotency_key` and `SQL-02` blocks a second open SCR (`409 SUB_CHANGE_REQUEST_CONFLICT`). |

---

## 6. Data & API Contract

| Layer | Contract Summary (Full details in `../docs/05-data-and-integration/`) |
| --- | --- |
| **Impact Preview (`API-02`)** | `POST /subscriptions/{subscription_id}/change-previews` · Input: `target_plan_id` · Output: `effective_at` + quota/feature impact. |
| **Create Schedule (`API-03`)** | `POST /subscriptions/{subscription_id}/change-requests` · Input: `preview_id`, `idempotency_key` · Output (`201 Created`): `change_request_id`, `status = SCHEDULED`, `effective_at` · Errors: `401`, `403`, `409 SUB_CHANGE_REQUEST_CONFLICT`, `409 SUB_IDEMPOTENCY_CONFLICT`. |
| **DB State** | `subscription_change_request.status`: `SCHEDULED` → `APPLIED` \| `EXECUTION_FAILED`. |
| **SQL Guards** | [`SQL-02`](../docs/05-data-and-integration/sql-invariants.md) (1 open SCR per subscription) · [`SQL-08`](../docs/05-data-and-integration/sql-invariants.md) (`APPLIED` downgrade must have `completed_at >= effective_at`). |

---

## 7. Acceptance Criteria & UAT Checklist

> **Source:** Full Given–When–Then steps (`AC-DOWN-04.1–04.8`) live in Jira [`SUB-7`](https://mindyworkflows.atlassian.net/browse/SUB-7). The checklist below anchors to verified UAT scenarios and database guards in `../docs/`.

- [ ] **`UAT-05` (Over-Quota Schedule & Soft Enforcement):** Over-quota Pro workspace (`18/10` projects) sees warning (`DNG-02.S03`), schedules Starter downgrade (`SCR = SCHEDULED`), keeps Pro active until `effective_at`, and deletes zero data (`SQL-02` = `0 rows`, `SQL-08` = `0 rows`).
- [ ] **`UAT-07` (Execution-Time Revalidation Failure):** Scheduled workspace becomes `PAST_DUE` or `RESTRICTED` before cycle end → execution fails safely, SCR moves to `EXECUTION_FAILED` (`DNG-03.S05`), and current plan + data stay intact (`SQL-08` = `0 rows`).
- [ ] **Post-Effective Soft Enforcement (`BR-DOWN-02`):** After `APPLIED`, over-quota workspace retains existing items and blocks only new over-limit creation.
- [ ] **Role & Conflict Guards (`API-03`):** Non-authorized member receives `403 SUB_ACCESS_FORBIDDEN`; second pending SCR receives `409 SUB_CHANGE_REQUEST_CONFLICT`.
