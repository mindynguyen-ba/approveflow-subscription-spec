# SPEC-US-02 — Configure & Preview Upgrade Quote

> **Derived Execution View (1-View Spec Card)** — Built for Developers and QA to scan in 60 seconds.  
> **Source of Truth:** [User Stories](../docs/04-specifications/user-stories.md) · [Functional Requirements](../docs/04-specifications/functional-requirements.md) · [Business Rules](../docs/03-process-and-states/business-rules.md) · [Scope & Constraints](../docs/01-business-context/scope-and-metrics.md) · [Main Cockpit](../docs/02-requirements-map/main-cockpit.md)

---

## TL;DR — Spec Summary

| Field | Specification |
| --- | --- |
| **Spec ID & Jira** | `SPEC-US-02` · Jira [`SUB-5`](https://mindyworkflows.atlassian.net/browse/SUB-5) (`Epic: SUB-1`) |
| **External Links** | [Confluence FR (`229429`)](https://mindyworkflows.atlassian.net/wiki/spaces/~712020023d2d45822847ceae0a13314552bb4b/pages/229429) · [Confluence Rules (`98325`)](https://mindyworkflows.atlassian.net/wiki/spaces/~712020023d2d45822847ceae0a13314552bb4b/pages/98325) · [Confluence API/SQL (`229453`)](https://mindyworkflows.atlassian.net/wiki/spaces/~712020023d2d45822847ceae0a13314552bb4b/pages/229453) · [Figma Canvas](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?m=auto&t=QUePBz10uS19CFF2-6) |
| **Status** | `BASELINED — SIMULATION` (API/SQL/UAT: `DESIGNED — NOT EXECUTED`) |
| **Canonical Slices** | [`SL-UPG-01`](../docs/02-requirements-map/main-cockpit.md) (Upgrade eligibility) · [`SL-UPG-02`](../docs/02-requirements-map/main-cockpit.md) (Preview upgrade quote) |
| **Primary Endpoints** | `API-02` `POST /subscriptions/{subscription_id}/change-previews` |
| **Affected Entities** | `Draft / In-Memory` quote only (no `SCR` persisted yet) |
| **Critical Guards** | Billing System pricing authority (`BR-PRICE-01`) · 15-minute TTL (`DEC-PRICE-01`) · No persisted SCR (`SQL-02` untouched) |

---

## 1. Context & Goal

- **Actor:** `Workspace Owner` or `Billing Admin`.
- **Precondition & Boundary:** User selected an eligible higher-rank plan on `PLN-01`. This step **only calculates and displays a temporary quote (`Draft / In-Memory`)** — it must **not** save an SCR or start payment.
- **Trigger:** User selects a higher plan (`Target Rank > Current Rank`) to preview upgrade cost.
- **Core Invariant:** ApproveFlow never calculates proration, tax/VAT, or discounts itself (`CON-ARCH-01`); every quote expires after **15 minutes** or immediately if any pricing input changes.

---

## 2. Business Rules & Constraints

### Business Rules *(Full catalogue in [Business Rules](../docs/03-process-and-states/business-rules.md))*

- **`BR-AUTH-01` (Authorization):** Only `Workspace Owner` or `Billing Admin` may generate an upgrade preview.
- **`BR-CHANGE-01` (Higher Rank):** Target plan rank must be strictly higher than current plan rank (`Target > Current`).
- **`BR-ELIG-01` & `BR-CHANGE-02` (Eligibility):** Block quote generation if a required invoice is `PAST_DUE` or another non-terminal SCR already exists.
- **`BR-BILL-01` (Billable Members):** Only active, non-guest members are billable; Guests are excluded. Billing System owns the count.
- **`BR-PRICE-01` (Pricing & 15m TTL):** Billing System calculates member charges, proration, VAT, discounts, and total payable amount. Quote expires after **15 minutes** or when any pricing input changes (`DEC-PRICE-01`).

### Constraints *(Canonical list in [Scope & Metrics](../docs/01-business-context/scope-and-metrics.md#2-constraints--platform))*

- **`CON-ARCH-01` (Pricing Authority):** Billing System is the single financial source of truth; ApproveFlow only requests and displays pricing results (`DEC-ARCH-01`).
- **`CON-COMM-01` (Currency & Tax):** Prices are in VND; catalogue prices exclude VAT and VAT is shown separately in the preview.
- **`CON-SCOPE-01` (Billing Cycle):** Monthly billing only.
- **`CON-PLAT-01` (Platform):** Desktop Web only.

---

## 3. Visual Flow & State (Inline)

### 3.1 Sequence Flow (`SD-01` — Preview Portion)

![SD-01 Upgrade Payment & Activation](../docs/assets/sequence-diagrams/sd-01-upgrade-payment-activation.png)

> **Focus (`US-02`):** Top portion of `SD-01` only — `API-02` (`POST /change-previews`) requests pricing from Billing System and returns a 15-minute `preview_id` (stops **before** `API-03`) · [Open SD-01 in Figma](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?node-id=123-2029&t=Ogx3OqmR8xs8fu0S-1)

### 3.2 UI States (`UPG-02.S01–S05`)

<details>
<summary>Show more: Journey 1 UI States (Focus on UPG-02.S01–S05 in middle third)</summary>

![Journey 1 UI States](../docs/assets/ui-states/journey-01-ui-states.png)

> **Focus (`US-02`):** Middle third of the board — `UPG-02.S01 Calculating` · `S02 Preview Ready` · `S03 Preview Expired` · `S04 Eligibility Blocked` · `S05 Calculation Error` · [Open Journey 1 UI States in Figma](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?node-id=68-1519&t=UwqJePsRSfPWZZcj-1)

</details>

---

## 4. Functional Specs (`Trigger → Condition → Action`)

| ID | Functional Requirement | Logic (`IF / THEN`) | Trace |
| --- | --- | --- | --- |
| **`FR-UPG-01`** | The system shall validate that the target plan has a higher rank than the current plan. | • **IF** `target_plan.rank <= current_plan.rank`<br><br>• **THEN** reject preview request with `400 SUB_TARGET_PLAN_INVALID` (`BR-CHANGE-01`) | `BR-CHANGE-01` · `API-02` |
| **`FR-UPG-02`** | The system shall verify the user has permission to upgrade and block quote generation when a required invoice is `PAST_DUE` or another non-terminal SCR exists. | • **IF** user lacks `BR-AUTH-01` (Owner/Billing Admin) → return `403 SUB_ACCESS_FORBIDDEN`<br><br>• **IF** invoice is `PAST_DUE` (`BR-ELIG-01`) or open SCR exists (`BR-CHANGE-02`) → block quote (`UPG-02.S04`, `409 SUB_CHANGE_NOT_ELIGIBLE` / `SUB_CHANGE_REQUEST_CONFLICT`) | `BR-AUTH-01` · `BR-ELIG-01` · `BR-CHANGE-02` |
| **`FR-UPG-03`** | The system shall request and display the Billing System calculation for billable members, remaining credit, proration, tax/VAT, applicable discounts and final payable amount. | • **IF** eligibility passes → call Billing System via `API-02`<br><br>• **THEN** display billable members (excluding Guests, `BR-BILL-01`), remaining credit, proration, discount, VAT, and final payable amount (`UPG-02.S02`) | `BR-BILL-01` · `BR-PRICE-01` · `CON-ARCH-01` |
| **`FR-UPG-04`** | The system shall display the new billing period, immediate effective timing and the quote's 15-minute validity window. | • **IF** preview returns `200 OK`<br><br>• **THEN** show the new billing period, immediate effective timing, and the **15-minute** validity countdown on `UPG-02.S02` | `BR-PRICE-01` · `DEC-PRICE-01` |
| **`FR-UPG-05`** | The system shall recalculate the quote when it expires or any pricing input changes before confirmation. | • **IF** 15-minute TTL expires OR member count / coupon / target plan changes<br><br>• **THEN** disable `Confirm & Pay` (`UPG-02.S03 Preview Expired`) and require a fresh `API-02` quote before `US-03` | `BR-PRICE-01` · `EX-INT-01` |

---

## 5. Contextual NFRs, Failure Modes & Open Decisions

> [!WARNING]
> **Critical Boundary Rules**
> - **No Premature Persistence:** Previewing a quote (`US-02`) must **not** create a row in `subscription_change_request`. Persistence only starts on explicit confirmation in `US-03` (`API-03`).
> - **No Local Pricing Math (`CON-ARCH-01`):** Frontend and ApproveFlow backend must never compute proration or VAT locally.

| Failure Mode | Severity | Safe State & Recovery |
| --- | --- | --- |
| Billing System unavailable or times out during preview | `P2 (MAJOR)` | Show `UPG-02.S05 Calculation Error` (`500 SUB_PRICING_UNAVAILABLE`); keep `Confirm & Pay` disabled and allow `Retry` (`EX-INT-01`). |
| Quote expires (> 15m) or billable members change before Pay | `P3 (CONTAINED)` | Move UI to `UPG-02.S03 Preview Expired`, block confirmation, and prompt user to recalculate (`API-02`). |
| Account becomes `PAST_DUE` or another SCR opens before preview | `P3 (CONTAINED)` | Show `UPG-02.S04 Eligibility Blocked` (`409`) with link to Payment Recovery (`US-06`) or existing SCR. |

---

## 6. Data & API Contract

| Layer | Contract Summary (Full details in `../docs/05-data-and-integration/`) |
| --- | --- |
| **Preview API (`API-02`)** | `POST /subscriptions/{subscription_id}/change-previews`<br>• **Input:** `target_plan_id` *(plus optional coupon/context)*<br>• **Output (`200 OK`):** `preview_id`, `expires_at` (15m TTL), `billable_members`, `proration`, `discount_amount`, `vat_amount`, `final_payable_amount`<br>• **Errors:** `400 SUB_TARGET_PLAN_INVALID`, `401`, `403`, `404 SUB_SUBSCRIPTION_NOT_FOUND`, `409 SUB_CHANGE_NOT_ELIGIBLE`, `409 SUB_CHANGE_REQUEST_CONFLICT`, `500 SUB_PRICING_UNAVAILABLE` |
| **DB State** | `SCR: Draft / In-Memory` — zero rows written to `subscription_change_request` or `payment_attempt`. |

---

## 7. Acceptance Criteria & UAT Checklist

> **Source:** Full Given–When–Then steps (`AC-UPG-02.1–02.6`) live in Jira [`SUB-5`](https://mindyworkflows.atlassian.net/browse/SUB-5). The checklist below anchors to verified UAT scenarios and contracts in `../docs/`.

- [ ] **`UAT-02` (Verified Pricing Preview):** Eligible Billing Admin selects Pro → `API-02` returns Billing System calculation (billable members excluding Guests, proration, VAT, discount, total, 15m TTL) without creating an SCR.
- [ ] **Expiry & Input Change (`DEC-PRICE-01`):** After 15 minutes or a pricing-input change, UI blocks confirmation (`UPG-02.S03`) and requires recalculation.
- [ ] **Eligibility & Conflict Guards (`BR-ELIG-01`, `BR-CHANGE-02`):** `PAST_DUE` invoice or existing open SCR blocks quote generation (`409` / `UPG-02.S04`).
- [ ] **Pricing Outage (`EX-INT-01`):** Billing System failure (`500 SUB_PRICING_UNAVAILABLE`) shows `UPG-02.S05` and keeps confirmation disabled.
