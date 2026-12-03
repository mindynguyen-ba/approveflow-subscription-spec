# SPEC-US-01 — View Current Subscription & Available Plans

> **Derived Execution View (1-View Spec Card)** — Built for Developers and QA to scan in 60 seconds.  
> **Source of Truth:** [User Stories](../docs/04-specifications/user-stories.md) · [Functional Requirements](../docs/04-specifications/functional-requirements.md) · [Business Rules](../docs/03-process-and-states/business-rules.md) · [Scope & Constraints](../docs/01-business-context/scope-and-metrics.md) · [Main Cockpit](../docs/02-requirements-map/main-cockpit.md)

---

## TL;DR — Spec Summary

| Field | Specification |
| --- | --- |
| **Spec ID & Jira** | `SPEC-US-01` · Jira [`SUB-4`](https://mindyworkflows.atlassian.net/browse/SUB-4) (`Epic: SUB-1`) |
| **External Links** | [Confluence FR (`229429`)](https://mindyworkflows.atlassian.net/wiki/spaces/~712020023d2d45822847ceae0a13314552bb4b/pages/229429) · [Confluence Rules (`98325`)](https://mindyworkflows.atlassian.net/wiki/spaces/~712020023d2d45822847ceae0a13314552bb4b/pages/98325) · [Confluence API/SQL (`229453`)](https://mindyworkflows.atlassian.net/wiki/spaces/~712020023d2d45822847ceae0a13314552bb4b/pages/229453) · [Figma Canvas](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?m=auto&t=QUePBz10uS19CFF2-6) |
| **Status** | `BASELINED — SIMULATION` (API/SQL/UAT: `DESIGNED — NOT EXECUTED`) |
| **Canonical Slices** | [`SL-UPG-01`](../docs/02-requirements-map/main-cockpit.md) (Discover and qualify plan options) |
| **Primary Endpoints** | `API-01` `GET /workspaces/{workspace_id}/subscription-context` · `API-07` (View Available Plans) · `API-08` (View Usage & Quota) |
| **Affected Entities** | `subscription`, `plan`, `usage_snapshot`, `subscription_change_request` (`SCR`, read-only) |
| **Critical Guards** | Read-only discovery (`SCR: N/A`) · RBAC action visibility (`BR-AUTH-01`) · `PAST_DUE` / open SCR blocking |

---

## 1. Context & Goal

- **Actor:** All active workspace members can view context, while billing-level actions are visible/enabled only for `Workspace Owner` or `Billing Admin`.
- **Precondition & Boundary:** Workspace has an active, past-due, or restricted Subscription. This story is **100% read-only** — it never creates an SCR or changes Subscription state.
- **Trigger:** User opens the `Subscription & Billing` screen (`PLN-01`).
- **Core Invariant:** Displayed plan rank, quota usage, and action buttons (`Upgrade`, `Downgrade`, `Current`, or `Blocked`) must always match the Subscription state and user role.

---

## 2. Business Rules & Constraints

### Business Rules *(Full catalogue in [Business Rules](../docs/03-process-and-states/business-rules.md))*

- **`BR-AUTH-01` (Authorization):** Only `Workspace Owner` or `Billing Admin` may see/use plan-change actions (`Upgrade` / `Downgrade`); regular members cannot trigger plan changes.
- **`BR-CHANGE-01` (Rank Classification):** Compare plan ranks (`Starter = 1`, `Basic = 2`, `Pro = 3`): `Target > Current` = Upgrade; `Target < Current` = Downgrade; equal = Current (`NO_CHANGE`).
- **`BR-ELIG-01` (Debt Block):** If a required invoice is `PAST_DUE`, block new upgrade/downgrade actions and show payment-recovery guidance.

### Constraints *(Canonical list in [Scope & Metrics](../docs/01-business-context/scope-and-metrics.md#2-constraints--platform))*

- **`CON-PLAN-01` (Product Scope):** Only `Starter`, `Basic`, and `Pro` plans exist (no custom or enterprise tiers).
- **`CON-COMM-01` (Currency & Tax):** Prices are in VND and catalogue prices exclude VAT.
- **`CON-SCOPE-01` (Billing Cycle):** Monthly billing only (`DEC-SCOPE-01`).
- **`CON-PLAT-01` (Platform):** Desktop Web only (no mobile-specific layout).

---

## 3. Visual Flow & State (Inline)

### 3.1 Interaction Flow (`Journey 1` Entry)

![Journey 1 Interaction Flow](../docs/assets/wireframes/journey-01-user-flow.png)

> **Focus (`US-01`):** Entry screen `PLN-01 Subscription & Billing` → read context & check eligibility before entering `UPG-02` (or `DNG-02`) · [Open Journey 1 Flow in Figma](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?node-id=39-2&t=Ogx3OqmR8xs8fu0S-1)

### 3.2 UI States (`PLN-01.S01–S04`)

<details>
<summary>Show more: Journey 1 UI States (Focus on PLN-01.S01–S04 at top third)</summary>

![Journey 1 UI States](../docs/assets/ui-states/journey-01-ui-states.png)

> **Focus (`US-01`):** Top third of the board — `PLN-01.S01 Loading` · `PLN-01.S02 Ready` · `PLN-01.S03 Blocked — Past Due` · `PLN-01.S04 Load Error` · [Open Journey 1 UI States in Figma](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?node-id=68-1511&t=UwqJePsRSfPWZZcj-1)

</details>

---

## 4. Functional Specs (`Trigger → Condition → Action`)

| ID | Functional Requirement | Logic (`IF / THEN`) | Trace |
| --- | --- | --- | --- |
| **`FR-PLAN-01`** | The system shall display the workspace's current plan, price, billing cycle and next billing date. | • **IF** user opens `PLN-01` (`API-01` succeeds)<br><br>• **THEN** display `current_plan`, monthly price (VND, excl. VAT), billing cycle, and next billing date (`PLN-01.S02`) | `API-01` · `CON-COMM-01` |
| **`FR-PLAN-02`** | The system shall display current usage against each applicable plan quota, including members, projects and storage. | • **IF** usage data loads from Usage Service (`API-08`)<br><br>• **THEN** show used vs. limit for active members, projects, and storage on `PLN-01.S02` | `API-08` · `Plan Catalogue` |
| **`FR-PLAN-03`** | The system shall display available plans, prices, quotas, feature entitlements and plan rank. | • **IF** plan catalogue loads (`API-07`)<br><br>• **THEN** render `Starter` (Rank 1), `Basic` (Rank 2), and `Pro` (Rank 3) with VND prices, quotas, and features (`CON-PLAN-01`) | `API-07` · `CON-PLAN-01` |
| **`FR-PLAN-04`** | The system shall display only plan-change actions permitted for the user's role and valid for the current plan and Subscription state. | • **IF** user is `Workspace Owner` or `Billing Admin` (`BR-AUTH-01`) AND Subscription is `ACTIVE` with no open SCR → enable `Upgrade` (`Target > Current`) and `Downgrade` (`Target < Current`) (`BR-CHANGE-01`)<br><br>• **IF** Subscription is `PAST_DUE` or `RESTRICTED` → block plan-change buttons and show recovery link (`PLN-01.S03`, `BR-ELIG-01`)<br><br>• **IF** user is `Agency Member` → hide or disable plan-change actions | `BR-AUTH-01` · `BR-CHANGE-01` · `BR-ELIG-01` |

---

## 5. Contextual NFRs, Failure Modes & Open Decisions

> [!WARNING]
> **Critical Technical Rules**
> - **Read-Only Guarantee:** `US-01` must never create an SCR or mutate Subscription/Invoice state.
> - **RBAC Enforcement (`NFR-SEC-01`):** Hiding buttons in the UI is not enough; backend APIs (`API-01`–`API-03`) must enforce `BR-AUTH-01` and return `403 SUB_ACCESS_FORBIDDEN` for unauthorized actions.

| Failure Mode | Severity | Safe State & Recovery |
| --- | --- | --- |
| Subscription context or usage service fails (`HTTP 500`) | `P2 (MAJOR)` | Show `PLN-01.S04 Load Error` (`SUB_CONTEXT_UNAVAILABLE`); do not show stale or guessed quota numbers; allow `Retry`. |
| Subscription is `PAST_DUE` or `RESTRICTED` | `P3 (CONTAINED)` | Show `PLN-01.S03 Blocked — Past Due`, disable Upgrade/Downgrade, and link directly to Payment Recovery (`US-06`). |
| Unauthenticated session or wrong workspace | `P3 (CONTAINED)` | Return `401 AUTH_SESSION_REQUIRED` or `404 SUB_WORKSPACE_NOT_FOUND`. |

---

## 6. Data & API Contract

| Layer | Contract Summary (Full details in `../docs/05-data-and-integration/`) |
| --- | --- |
| **Context Query (`API-01`)** | `GET /workspaces/{workspace_id}/subscription-context`<br>• **Input:** Path `workspace_id`<br>• **Output (`200 OK`):** Current plan, billing cycle, next billing date, Subscription status, open SCR summary (if any), and role-permitted actions<br>• **Errors:** `401 AUTH_SESSION_REQUIRED`, `403 SUB_ACCESS_FORBIDDEN`, `404 SUB_WORKSPACE_NOT_FOUND`, `404 SUB_SUBSCRIPTION_NOT_FOUND`, `500 SUB_CONTEXT_UNAVAILABLE` |
| **Inventory APIs (`API-07`, `08`)** | `API-07` View Available Plans · `API-08` View Usage & Quota *(routes deferred to OpenAPI)*. |
| **DB State** | Read-only across `subscription`, `plan`, `invoice`, and `subscription_change_request` (`SCR: N/A`). |

---

## 7. Acceptance Criteria & UAT Checklist

> **Source:** Full Given–When–Then steps (`AC-PLAN-01.1–01.6`) live in Jira [`SUB-4`](https://mindyworkflows.atlassian.net/browse/SUB-4). The checklist below anchors to verified UAT scenarios and contracts in `../docs/`.

- [ ] **`UAT-01` (Context & Action Classification):** Billing Admin on `ACTIVE` Basic plan sees accurate plan, usage (`projects`, `storage`, `members`), and valid actions (`Upgrade` to Pro, `Downgrade` to Starter, `Current` on Basic).
- [ ] **`BR-ELIG-01` (`PAST_DUE` Block):** Workspace with a `PAST_DUE` invoice shows `PLN-01.S03 Blocked — Past Due` and disables Upgrade/Downgrade actions.
- [ ] **`BR-AUTH-01` (Role Guard):** `Agency Member` cannot see or trigger plan-change actions (`403 SUB_ACCESS_FORBIDDEN` if called directly).
- [ ] **Load Failure (`EX-INT-01`):** `API-01` failure (`500 SUB_CONTEXT_UNAVAILABLE`) shows `PLN-01.S04 Load Error` with `Retry` and hides uncertain quota numbers.
