# ApproveFlow Subscription Specification

> Repository baseline exported exclusively from Confluence folder `98311`.
>
> Evidence status: **BASELINED — SIMULATION** / **DESIGNED — NOT EXECUTED** unless a source section states otherwise.

## Release 1 · Live portfolio

[**Open the live ApproveFlow showcase**](https://approveflow-subscription-spec-web.vercel.app/plans) · [**Read the Journey 1 spec**](spec-cards/US-03-confirm-pay-activate.md) · [**See the Basic → Pro evidence**](#basic--pro-in-three-captures)

ApproveFlow is an IT Business Analysis portfolio project that traces a B2B subscription upgrade from business rules and acceptance criteria through a working application. The public showcase lets readers explore the fictional workspace and compare plans in read-only mode.

Release 1 was accepted and frozen after **9/9 Final Human UAT checks passed**. The deployed public showcase is based on commit `e41a1ad`. In the protected Basic → Pro demo, the checkout simulates payment, the application persists the upgrade, and a paid activation failure can be retried on the same request. The recovery evidence shows **one successful payment and two activation attempts** before Pro becomes active.

### Basic → Pro in three captures

1. [Upgrade quote](docs/11-live-demo/evidence/release-1-overnight/upgrade-quote-desktop.png) — Prorated Pro charge and unused Basic credit for two billable members. The existing billing-cycle end date stays the same.
2. [Payment confirmed, activation failed](docs/11-live-demo/evidence/release-1-overnight/journey-activation-retry-failed.png) — Basic stays active after the simulated payment is confirmed. The customer can retry activation on the same request.
3. [Grafana recovery trace](docs/11-live-demo/evidence/j1-live-system-trace-live/uat-04-current-canvas.png) — The recorded UAT-04 request finished with **one successful payment, two activation attempts and Pro active**.

These screenshots come from earlier verification runs with synthetic workspaces and simulated payments. [Browser UAT report](docs/11-live-demo/browser-uat-journey-1.md)

The original BA specification below retains the Confluence/Jira baseline and its evidence labels.

| New area | Purpose / evidence status |
| --- | --- |
| [Product design](docs/09-product-design/product-architecture.md) | Design direction and new agency workspace references |
| [Implementation](docs/10-implementation/implementation-scope.md) | Journey 1 Basic → Pro has demo acceptance. Journeys 2 and 3 remain in the product roadmap. |
| [Web application](apps/web/README.md) | Customer App with simulated checkout, persisted upgrade status and authenticated AP Support. |
| [Database](supabase/README.md) | Hosted demo migrations and SQL-01–05 verified with synthetic fixtures. |
| [Journey 1 test evidence](docs/11-live-demo/test-evidence.md#human-uat--journey-1--17-december-2026-ict) | Earlier local and hosted checks cover the quote, checkout, activation and recovery. |
| [Operations](docs/11-live-demo/j1-subscription-operations.md) | Local Grafana reads scoped hosted traces. Local Loki supplies runtime diagnostics. |
| [Historical Release 1 handoff](docs/11-live-demo/release-1-overnight-handoff.md) | RC2 regression evidence and the pre-approval handoff. |

## Role-based reading path

**Switching accounts or agents?** Open a current checkout at the project root. See [project memory](MEMORY.md) and the [latest refresh](https://github.com/mindynguyen-ba/approveflow-subscription-spec/actions/workflows/memory.yml). For clients without hook support, use this prompt.

```text
Read AGENTS.md and MEMORY.md on this branch. Check recent changes, summarize the last verified outcome and open risks, then continue the agreed task. If no task is active, ask which topic to resume.
```

<details>
<summary>Automatic handoff for Codex, Claude Code and Antigravity</summary>

1. **Goal** — Resume from shared GitHub history without access to another agent’s chat or machine.
2. **Role in pipeline** — On a push or merge to `feat/live-demo`, [GitHub Actions](.github/workflows/memory.yml) refreshes the shared snapshot. On opening the repository, allow its reviewed hooks once per client or whenever prompted. [Codex](.codex/hooks.json) and [Claude Code](.claude/settings.json) read at SessionStart and check at UserPromptSubmit. [Antigravity](.agents/hooks.json) checks at PreInvocation. Open this repository as the workspace root.
3. **Input** — Published commits and the decision register. The [reader](scripts/memory_hook.py) makes a fixed anonymous HTTPS GET for the public memory. It never uploads prompts, responses, uncommitted files or credentials. Normal client context goes to your chosen model.
4. **Output** — The [writer](scripts/sync_memory.py) replaces only the marked GitHub activity block. It lists four project commits, affected areas, suggested checks and selected decisions with reasons. It also picks up explicit lines such as `Decision:`, `Why:`, `Trade-off:` and `Next:` in the latest project commit, when present. Keep reviewed handoff notes outside the markers.
5. **Core logic** — Each client injects the shared branch snapshot as reference material, checking again on eligible events after 30 seconds. Only a session digest and timestamp are cached in Git metadata. The writer ignores memory-only commits when calculating activity and skips unchanged output.
6. **Dependencies** — A checkout containing the hooks, Python 3.9+, Git, curl and network access for fresh data. GitHub Actions needs contents write permission on the shared branch. No personal token is required by the scripts. After the bot commits, fetch the latest branch before more edits. To disable local reads, disable the project hooks in the client.
7. **Failure modes** — Offline or rate-limited clients label the local fallback as potentially stale. A GitHub browser tab or chat without a hook runner cannot inject context. Feature branches contribute after merge. Private discussion and unpushed work stay outside the shared memory. A rejected push or failed validation appears in Actions. Check the newest run and use **Run workflow** on the shared branch to retry. Review the diff before resolving any concurrent change.

</details>

| Stakeholder Role | Key Questions Answered | Start Here |
| --- | --- | --- |
| **Exec / Sponsor** | Business objectives, scope boundaries, and expected value/ROI? | [Business Brief](docs/01-business-context/business-brief.md) · [ROI and Metrics Plan](docs/08-measurement-and-evidence/roi-and-metrics-plan.md) |
| **PO / Product Manager** | End-to-end slice status, backlog scope, and approved/open decisions? | [Main Cockpit](docs/02-requirements-map/main-cockpit.md) · [Architecture Decisions](docs/07-governance-and-decisions/architecture-decisions.md) |
| **CS / Finance / Billing Ops** | System boundaries, manual recovery ownership, and 30-day grace rules? | [BPMN Workflows](docs/03-process-and-states/bpmn-workflows.md) · [Exception Matrix](docs/03-process-and-states/exception-matrix.md) · [Business Rules](docs/03-process-and-states/business-rules.md) |
| **Dev / Tech Lead / QA** | 60-second sprint blueprint: FR, contextual NFR, API/SQL contracts, and AC? | [1-View Spec Cards (`US-01`–`US-06`)](spec-cards/README.md) · [UAT Specification](docs/06-validation-and-uat/uat-specification.md) |
| **Change Control / Audit** | Full requirement coverage and downstream impact of a rule or scope change? | [Traceability Map](docs/02-requirements-map/traceability-map.md) · [Change Requests](docs/07-governance-and-decisions/change-requests.md) |

## Repository navigation

| Area | Repository documents |
| --- | --- |
| **Quick Engineering View** | [**1-View Spec Cards (`US-01`–`US-06`)**](spec-cards/README.md) — *60-second Sprint & Tech Lead view* |
| Business context | [Business Brief](docs/01-business-context/business-brief.md) · [Scope and Metrics](docs/01-business-context/scope-and-metrics.md) · [Plan Catalogue](docs/01-business-context/plan-catalogue.md) |
| Requirements map | [Main Cockpit](docs/02-requirements-map/main-cockpit.md) · [Traceability Map](docs/02-requirements-map/traceability-map.md) · [Coverage Matrix](docs/02-requirements-map/coverage-matrix.md) |
| Process and states | [BPMN Workflows](docs/03-process-and-states/bpmn-workflows.md) · [State Transition Models](docs/03-process-and-states/state-transition-models.md) · [Business Rules](docs/03-process-and-states/business-rules.md) · [Exception Matrix](docs/03-process-and-states/exception-matrix.md) · [End-to-End System Behavior](docs/03-process-and-states/end-to-end-system-behavior.md) |
| Specifications | [User Stories](docs/04-specifications/user-stories.md) · [Functional Requirements](docs/04-specifications/functional-requirements.md) · [UI State Specifications](docs/04-specifications/ui-state-specs.md) |
| Data and integration | [ERD and Data Dictionary](docs/05-data-and-integration/erd-and-data-dictionary.md) · [API Contracts](docs/05-data-and-integration/api-contracts.md) · [Sequence Diagrams](docs/05-data-and-integration/sequence-diagrams.md) · [SQL Invariants](docs/05-data-and-integration/sql-invariants.md) |
| Validation and UAT | [UAT Specification](docs/06-validation-and-uat/uat-specification.md) |
| Governance and decisions | [Architecture Decisions](docs/07-governance-and-decisions/architecture-decisions.md) · [Assumption Register](docs/07-governance-and-decisions/assumption-register.md) · [Open Questions](docs/07-governance-and-decisions/open-questions.md) · [Change Requests](docs/07-governance-and-decisions/change-requests.md) |
| Measurement and evidence | [ROI and Metrics Plan](docs/08-measurement-and-evidence/roi-and-metrics-plan.md) · [Communication and Decision Evidence](docs/08-measurement-and-evidence/communication-and-decision-evidence.md) |
| Supporting artifacts | [Diagram Assets](docs/assets/) · [PoC Automation](poc-automation/README.md) · [Source Manifest](docs/source-manifest.yaml) |

This mirror packages business-level API contracts and AC coverage from Confluence. Delivery-level OpenAPI/JSON Schema and detailed Jira Gherkin remain outside the repository until their authoritative sources are approved.

## Diagram registry

Final Confluence-hosted exports are packaged under `docs/assets/` for BPMN, State Machine, Wireframe, UI States, DFD, ERD and Sequence Diagram. Each consuming specification uses repository-relative links; source page, attachment ID and Figma link remain in the manifest or document.

---

> Source: [01. Project Home & Portfolio Summary](https://mindyworkflows.atlassian.net/wiki/spaces/~712020023d2d45822847ceae0a13314552bb4b/pages/98315) · Content ID `98315`

**ApproveFlow — B2B SaaS Subscription Engine**  
A traceable requirement baseline and architectural specification for self-service subscription lifecycle.

BASELINED — SIMULATION **Ready for Engineering walkthrough; not production-ready evidence.**

## 1. Project Snapshot & Metadata

| **Field** | **Specification Value** |
| --- | --- |
| Product | ApproveFlow — B2B client approval platform |
| Domain | SaaS subscription billing, payment recovery, entitlement and access lifecycle |
| Project type | IT Business Analysis portfolio simulation |
| Author role | Technical Business Analyst |
| Primary platform | Desktop Web; modern browser experience |
| Delivery phase | Requirement baseline and engineering hand-off |
| Baseline status | BASELINED — SIMULATION |
| External workspace links — access may be required | [Jira Backlog](https://mindyworkflows.atlassian.net/jira/software/projects/SUB/boards/2?filter=&groupBy=none&atlOrigin=eyJpIjoiNWJkMmQyNThlODE4NGY3N2I3ZmFiNDUwNjZmZmFmOGQiLCJwIjoiaiJ9) · [Figma Canvas](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?m=auto&t=QUePBz10uS19CFF2-6) · [Postman Mock Collection](https://mindy-workflows-4402981.postman.co/workspace/af7a4bfd-a892-4d38-8534-cee67ef4f9e4/collection/59058682-f1c3c4a6-ed79-43f7-99f2-5cd9b1b03669) |

## 2. Executive Summary & Business Outcomes

| **View** | **Statement** |
| --- | --- |
| Current state | Subscription changes and recurring-payment recovery rely on manual Support, Finance and Operations hand-offs, increasing latency and inconsistency risk. |
| Target state | Authorized Workspace Owners and Billing Admins can upgrade, schedule or cancel a downgrade, and recover failed recurring payments through traceable state-driven workflows. |
| Business objective | Reduce routine assisted handling while protecting pricing fidelity, payment idempotency, entitlement accuracy, recovery timing and customer data. |

### Measurable Success Targets

**Measurement status:** targets are baselined for future delivery measurement; the portfolio simulation has no production baseline.

| **ID** | **Metric / Guardrail** | **Target** | **Evidence Status** |
| --- | --- | --- | --- |
| `BSM-01` | Self-Service Completion Rate | ≥ 80% | Target only — post-release measurement required |
| `BSM-02` | Support-Assisted Plan-Change Rate | ≤ 20% | Target only — post-release measurement required |
| `BSM-03` | Median Upgrade Activation Time | ≤ 5 minutes | T01 mock run: 45s; not production evidence |
| `BSM-06` | Entitlement Activation Accuracy | 100% | Target only |
| `QG-01` | Duplicate charges | 0 incidents | Design invariant; implementation validation pending |
| `QG-06` | Data loss caused by downgrade | 0 records | Design invariant; SQL/UAT execution pending |

Canonical definitions: [Scope and Metrics](docs/01-business-context/scope-and-metrics.md) · [ROI and Metrics Plan](docs/08-measurement-and-evidence/roi-and-metrics-plan.md)

## 3. Scope, Boundaries & Architectural Decisions

| **Capability** | **In Scope** | **Boundary / Out of Scope** | **Decision Rationale** |
| --- | --- | --- | --- |
| Self-Service Upgrade | Eligible higher tier, authoritative pricing preview, hosted payment and entitlement activation after verified payment. | Desktop Web only; responsive mobile and native apps excluded. | Focuses the MVP on the B2B billing-admin journey. |
| Scheduled Downgrade | Quota-impact review, cycle-end scheduling, pre-effective-date cancellation and soft enforcement. | No immediate mid-cycle downgrade; annual billing excluded. | Preserves paid value and avoids refund/proration complexity. |
| Payment Failure Recovery | Retry payment, processor-hosted payment-method update, 30-day/720-hour Grace Period, restriction and restoration. | Payment Processor implementation and raw card data remain external. | Keeps sensitive card data outside the ApproveFlow boundary; this is not a PCI certification claim. |
| Pricing Calculation | ApproveFlow requests, receives, validates and displays pricing results. | Billing System calculates members, proration, tax/VAT, discounts and totals. | One financial source of truth prevents duplicated pricing logic. |
| Entitlement & Data | Apply plan capabilities, quota and access outcomes after approved state transitions. | Downgrade or restriction must not delete retained customer data. | Soft enforcement restricts new over-quota activity while preserving data. |

**Critical invariants:** one non-terminal Subscription Change Request (SCR) per workspace; no second charge during activation retry; upgrade completes only after entitlement activation; access restores only when no required invoice remains `PAST_DUE`.

**Decision source**: [Architecture and Business Decision Log — 20/20 decisions](docs/07-governance-and-decisions/architecture-decisions.md)

## 4. Plan Structure & Commercial Model

| **Plan** | **Rank** | **Price / Active Member / Month** | **Target Segment** |
| --- | --- | --- | --- |
| Starter | 1 | 39,000 VND | Small teams getting started |
| Basic | 2 | 79,000 VND | Growing teams managing multiple projects |
| Pro | 3 | 149,000 VND | Teams needing advanced automation and governance |

- **Billing:** monthly only, VND; catalogue prices exclude VAT.
- **Upgrade:** immediate only after verified payment and successful entitlement activation.
- **Downgrade:** scheduled at billing-cycle end; existing data is preserved.

**Configuration source**: [Plan Catalogue and Entitlement Matrix](docs/01-business-context/plan-catalogue.md)

## 5. Core Capabilities & User Story Mapping

| **Epic / Capability** | **Business Outcome** | **User Stories** |
| --- | --- | --- |
| [Epic 1 — Self-Service Upgrade](https://mindyworkflows.atlassian.net/browse/SUB-1) | Review authoritative pricing, pay safely and receive the purchased entitlement without duplicate charge. | [US-01 — View Subscription & Plans](https://mindyworkflows.atlassian.net/browse/SUB-4) [US-02 — Preview & Confirm Upgrade](https://mindyworkflows.atlassian.net/browse/SUB-5) [US-03 — Complete Upgrade & View Outcome](https://mindyworkflows.atlassian.net/browse/SUB-6) |
| [Epic 2 — Scheduled Downgrade](https://mindyworkflows.atlassian.net/browse/SUB-2) | Assess quota impact, schedule the lower tier and cancel before the effective date. | [US-04 — Schedule Downgrade](https://mindyworkflows.atlassian.net/browse/SUB-7) [US-05 — Cancel Scheduled Downgrade](https://mindyworkflows.atlassian.net/browse/SUB-8) |
| [Epic 3 — Payment Failure Recovery](https://mindyworkflows.atlassian.net/browse/SUB-3) | Recover recurring payment within Grace Period and restore access after required debt is cleared. | [US-06 — Recover from Payment Failure](https://mindyworkflows.atlassian.net/browse/SUB-9) |

**Baseline coverage:** 3 Epics · 6 User Stories · 40 Acceptance Criteria.

## 6. Project Artifact Map & Verification Status

| **Layer** | **Canonical Artefact** | **Coverage** | **Verification Status** |
| --- | --- | --- | --- |
| Vision, scope & governance | [Business Brief](docs/01-business-context/business-brief.md) · [Decision Log](docs/07-governance-and-decisions/architecture-decisions.md) | 20 approved simulation decisions | BASELINED |
| Process & state | [BPMN Process Models](docs/03-process-and-states/bpmn-workflows.md) · [State Transition Model](docs/03-process-and-states/state-transition-models.md) | As-Is + 3 To-Be workflows; Subscription and SCR FSMs | BASELINED |
| Requirements & traceability | [Functional Requirements](docs/04-specifications/functional-requirements.md) · [Requirements Map — Main Cockpit](docs/02-requirements-map/main-cockpit.md) | 6 Stories / 40 AC; end-to-end trace | BASELINED |
| UX & interaction | [Wireframes & UI States](docs/04-specifications/ui-state-specs.md) | Default, loading, error, blocked and success states across 3 journeys | BASELINED |
| Data & rules | [ERD & Data Dictionary](docs/05-data-and-integration/erd-and-data-dictionary.md) · [Business Rules & Decision Tables](docs/03-process-and-states/business-rules.md) | Logical model, enums, invariants and decision logic | BASELINED — SIMULATION |
| API, sequence & SQL | [API Contracts](docs/05-data-and-integration/api-contracts.md) · [Sequence Diagrams](docs/05-data-and-integration/sequence-diagrams.md) · [SQL Invariants](docs/05-data-and-integration/sql-invariants.md) | API-01–08, SD-01–03, SQL-01–08 | DESIGNED — NOT EXECUTED |
| Business acceptance | [UAT Specification](docs/06-validation-and-uat/uat-specification.md) | 9 Must scenarios and sign-off gates | DESIGNED — NOT EXECUTED |
| Technical prototype | [Paid Upgrade Activation Monitoring PoC](poc-automation/README.md) | 8 author-run mock scenarios; limited US-03 monitoring slice | MANUAL SIMULATION EXECUTED |

## 7. Current Readiness & Engineering Hand-off

**Ready for walkthrough**

- Scope, boundaries and 20 decisions are baselined.
- Process, state, rule, requirement, UX and logical data models are traceable.
- 6 Stories and 40 AC provide implementation and QA entry points.

**Evidence still required**

- Executed API integration and SQL invariant results.
- UAT execution and business sign-off.
- Independent, accessible PoC run artefacts.
- Production metrics, security validation and operational readiness.

### Hand-off Contract

| **Before implementation** | **During delivery** | **Release gate** |
| --- | --- | --- |
| Engineering confirms feasibility, service ownership, API error contracts, retry/backoff and observability. | Dev/QA preserve traceability from decision and rule through Story/AC, state transition, test and defect. | No production-readiness claim until integration, SQL, UAT, security and operational evidence are executed and reviewable. |

## 8. Portfolio Competencies Demonstrated

| **Competency** | **Evidence** |
| --- | --- |
| Requirements Engineering & Traceability | [Requirements Map — Main Cockpit](docs/02-requirements-map/main-cockpit.md) traces 5 business objectives, 12 business rules and 34 functional requirements through 3 Epics, 6 Jira Stories and 40 acceptance criteria to SQL-01–08 and 9 UAT scenarios. |
| Process, State & Boundary Modeling | [4 BPMN collaboration models](docs/03-process-and-states/bpmn-workflows.md) (1 As-Is, 3 To-Be), [2 domain state machines](docs/03-process-and-states/state-transition-models.md) (Subscription and SCR) and [3 sequence diagrams](docs/05-data-and-integration/sequence-diagrams.md) cover system ownership, asynchronous callbacks, retry, timeout and exception paths. |
| Data Integrity & Integration Reasoning | [Logical ERD and Data Dictionary](docs/05-data-and-integration/erd-and-data-dictionary.md) plus [API-01–08](docs/05-data-and-integration/api-contracts.md) and [SQL-01–08](docs/05-data-and-integration/sql-invariants.md) specify payment idempotency, conditional invoice/SCR parentage, entitlement consistency and the zero-data-loss downgrade invariant. |
| Engineering Integrity | [20/20 simulation decisions](docs/07-governance-and-decisions/architecture-decisions.md) are baselined; the [Technical PoC records 8/8 author-run mock scenarios](poc-automation/README.md); API/SQL validation and 9 UAT scenarios remain DESIGNED — NOT EXECUTED, with no production-readiness claim. |

## Usage & Copyright

This repository is published solely as a Business Analysis portfolio case study.

All rights reserved. No permission is granted to copy, redistribute, modify, or use its contents for commercial or derivative purposes without prior written consent.

