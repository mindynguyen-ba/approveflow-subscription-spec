# ApproveFlow project memory

Manual review: 2026-12-30 · Release evidence through `00ca025` on `feat/live-demo`

## GitHub activity

Generated from published project changes, newest first. Checks below are suggestions. The curated handoff records the last reviewed scope.

<!-- approveflow:sync:start -->

- 2026-12-30 [6b07349d](https://github.com/mindynguyen-ba/approveflow-subscription-spec/commit/6b07349de5f97dbc559a6b609a1c64dde04d1b23) · docs, handoff · Refresh shared project memory on GitHub and load it in three agent clients
- 2026-12-30 [efeeaabf](https://github.com/mindynguyen-ba/approveflow-subscription-spec/commit/efeeaabf67693d642bf8394b541580b1e91ca5e3) · docs, handoff · Document shared ApproveFlow project memory and branch handoff
- 2026-12-20 [00ca025a](https://github.com/mindynguyen-ba/approveflow-subscription-spec/commit/00ca025a775a014031bdec68984fa6f6b418e5c3) · docs, evidence · Curate Basic to Pro evidence for the portfolio
- 2026-12-20 [c8d8f785](https://github.com/mindynguyen-ba/approveflow-subscription-spec/commit/c8d8f785040af8c1a3cc217595b9fc22e005e6f5) · app, docs · Document accepted Release 1 for the portfolio

**Suggested checks for the latest change** — check the memory run and hook output. Then compare the documented scope with release evidence.

**Latest commit notes** · For review only

- Decision — Use a GitHub workflow for published changes and read-only project hooks for session context.
- Reason — A missed handoff in one client should not hide published work from the next session.
- Trade-off — Private conversations and unpushed work remain outside the shared snapshot.
- Next — Check the workflow result and confirm all three hook formats receive the published snapshot.

**[Decision register](docs/07-governance-and-decisions/architecture-decisions.md)** · 20 entries. Selected statements and reasons

- DEC-UPG-01 — An upgrade is complete only after target-plan entitlements activate successfully. Payment success moves the SCR through ACTIVATION_PENDING; it is not yet APPLIED. **Reason** — Separates successful collection from successful service delivery.
- DEC-UPG-02 — If payment succeeds but entitlement activation fails, retain the successful payment, move the SCR to ACTIVATION_FAILED, allow retry and never charge again. **Reason** — Protects customers from duplicate charges while enabling safe recovery.

<!-- approveflow:sync:end -->

## Current focus and handoff

Release 1 is frozen. Commit `00ca025` curated the Basic → Pro portfolio evidence. No new delivery task is assigned in this handoff. If the request is simply “continue”, summarize the release boundary below and ask which topic to pick up. A roadmap item does not authorize implementation or deployment.

To resume from GitHub, open the branch containing the work. Read [AGENTS.md](AGENTS.md), then compare this snapshot with the latest commits, any linked PR and the relevant files. A fresh checkout is sufficient for this handoff. Private chat history and external accounts are unnecessary for reading the project state.

## Current state and evidence

- **Accepted scope.** The [Release 1 summary](README.md#release-1--live-portfolio) records 9/9 Final Human UAT checks passed. The public showcase at `e41a1ad` is read-only. The protected demo covers Journey 1 (US-01–03), with persisted subscription changes and simulated payments.
- **Recovery evidence.** In the recorded [UAT-04 trace](docs/11-live-demo/evidence/j1-live-system-trace-live/uat-04-current-canvas.png), one successful payment and two activation attempts ended with Pro active. See the [three captures](README.md#basic--pro-in-three-captures) for the quote, failure and recovery. This is historical evidence. No fresh UAT or production payment is implied.
- **Roadmap.** [Implementation scope](docs/10-implementation/implementation-scope.md) covers three journeys. Scheduled downgrade (US-04–05) and recurring payment recovery (US-06) are outside Release 1 acceptance. Older [test logs](docs/11-live-demo/test-evidence.md) describe intermediate runs. Check the release summary for the accepted outcome.

## Decisions, reasons and trade-offs

Use the [decision register](docs/07-governance-and-decisions/architecture-decisions.md) and [business rules](docs/03-process-and-states/business-rules.md) for exact requirements.

| Reference | Decision and reason | Trade-off |
| --- | --- | --- |
| BR-PRICE-01 | Billing owns pricing. A quote expires after 15 minutes or when a pricing input changes, protecting the customer from stale totals. | The user must review a refreshed quote before confirmation. |
| DEC-UPG-01/02 | Mark the change request (SCR) `APPLIED` only after successful payment and entitlement activation. Retry failed activation on the same paid SCR to prevent duplicate charges. | Basic remains active during recovery. Support must distinguish payment from activation status. |
| DEC-DOWN-01–03 | Apply a downgrade at cycle end and retain excess data and configuration to protect paid access and customer work. | New over-quota creation is restricted and excess workflows may pause. |
| DEC-GRACE-01 | Start a fixed 720-hour grace period when a required invoice becomes `PAST_DUE` so the expiry time is unambiguous. | Current access continues while new plan changes are blocked. |

## Open risks and next actions

Choose the row matching the requested work. No changes are scheduled.

| Topic | First check | What to establish |
| --- | --- | --- |
| Upgrade or retry | Trace [US-03](spec-cards/US-03-confirm-pay-activate.md) through [state transitions](docs/03-process-and-states/state-transition-models.md), [API contracts](docs/05-data-and-integration/api-contracts.md) and [SQL invariants](docs/05-data-and-integration/sql-invariants.md). | Check payment and activation separately. Verify repeated callbacks and retries cannot cause a second charge. |
| AP Support | Read the [503 investigation](docs/11-live-demo/activation-503-investigation.md) and look for newer evidence. | The historical cause remains undetermined. Distinguish a support response failure from a billing failure. |
| Future journey | Select [US-04](spec-cards/US-04-schedule-execute-downgrade.md), [US-05](spec-cards/US-05-cancel-scheduled-downgrade.md) or [US-06](spec-cards/US-06-payment-failure-recovery.md). | Confirm scope and map exceptions to [UAT scenarios](docs/06-validation-and-uat/uat-specification.md) before changing code. |

## Verification and maintenance

2026-12-30 — Checked the handoff against repository documents and recorded evidence. `python3 scripts/validate_repository.py` passed and `python3 -B -m unittest discover -s tests` passed 23/23. No application or live environment checks were run for this documentation change. For subsequent work, record the actual checks, results, untested areas and links to evidence here. Keep the latest stopping point at the top. Follow the [handoff instructions](AGENTS.md) before publishing an update.
