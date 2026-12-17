# Change Requests

> Source: [Change Requests](https://mindyworkflows.atlassian.net/wiki/pages/360497) · Content ID `360497`

This page records formal change requests raised after the approved requirements baseline. Each request must be impact-assessed before it is approved, rejected or deferred.

# Current Status

NO FORMAL CHANGE REQUEST RECORDED

No post-baseline scope or requirement change has been submitted in this simulation project.

# CR Register

| **CR ID** | **Requested Change** | **Impacted Slices** | **From → To** | **Decision** | **Status** |
| --- | --- | --- | --- | --- | --- |
| `CR-AF-001` | Prevent cancellation after processing starts | `SL-UPG-02` | `v1.0 → v1.1` | Approved | `REVISED` |

# Specification Corrections

## US-03 activation outcome

**Classification:** Specification Correction. **Status:** Applied to the repository baseline. **Approval:** The requester approved Option A in the BA Decision on 17 December 2026 ICT.

**Rationale:** The rule and decision table used `ACTIVATION_PENDING` for a recorded activation failure. This correction aligns them with `DEC-UPG-01`, which places a verified payment with no activation outcome in `ACTIVATION_PENDING`, and `DEC-UPG-02` and the Final Resolution of `OQ-UPG-02`, which place a recorded activation failure in `ACTIVATION_FAILED`. The current plan and existing payment are retained in both cases. Recovery resumes an interrupted pending attempt or retries a recorded failed attempt under the same SCR without another charge. [Decision Log](architecture-decisions.md#2-plan-changes--concurrency-control) · [Open Questions Register](open-questions.md#2-p1--business-rules--state-machine-execution)

**Affected entries:** `BR-UPG-01` and `DT-UPG-02`. **Traceability:** `US-03`, `FR-UPG-07/09/10`, `AC-UPG-03.2–03.6`, `ST-CR-07–10`, `EX-UPG-03`, `API-05/06`, `UPG-03.S03–S05`, `UAT-02/04`, and `SQL-02/03/05`. `OPEN-CR-02` remains unresolved. [Corrected entries](../03-process-and-states/business-rules.md) · [State model and open lifecycle decisions](../03-process-and-states/state-transition-models.md) · [Acceptance criteria](../../spec-cards/US-03-confirm-pay-activate.md#7-acceptance-criteria--uat-checklist) · [UAT specification](../06-validation-and-uat/uat-specification.md)

**Before and after**

```diff
-| `BR-UPG-01` | An upgrade is complete only after verified payment and successful target-plan entitlement activation. If payment succeeds but activation fails, retain the payment result, set `ACTIVATION_PENDING`, retry activation and never charge again. Duplicate callbacks return the original result through the idempotency key. | ApproveFlow Orchestrator / Entitlement Service | `DEC-UPG-01` · `DEC-UPG-02` |
+| `BR-UPG-01` | An upgrade is complete only after verified payment and successful target-plan entitlement activation. After payment is verified, the SCR is `ACTIVATION_PENDING` while the current activation attempt has no recorded outcome. A recorded failure outcome for that attempt moves the SCR to `ACTIVATION_FAILED`. Both states retain the current subscription plan and the existing successful payment. Recovery resumes an interrupted pending attempt. A recorded failed attempt may be retried through a new activation attempt under the same SCR. Recovery must never create an additional charge. Duplicate callbacks return the original result through the idempotency key. | ApproveFlow Orchestrator / Entitlement Service | `DEC-UPG-01` · `DEC-UPG-02` |
-| `DT-UPG-02` | Success | No | Failed / Timeout | `ACTIVATION_PENDING` | Confirm payment received; activation is still in progress. | Start background activation retry; expose manual retry; escalate on exhaustion. | `BR-UPG-01` |
+| `DT-UPG-02` | Success | No | Recorded failure for the current activation attempt, including a timeout recorded as failure | `ACTIVATION_FAILED` | Confirm payment received and show the activation failure. Keep the current subscription plan and successful payment. | Allow a new activation attempt on the same SCR without another charge. Expose manual retry where authorized. Background retry and escalation details remain subject to `OPEN-CR-02`. | `BR-UPG-01` |
```
