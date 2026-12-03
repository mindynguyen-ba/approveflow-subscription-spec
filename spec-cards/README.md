# ApproveFlow — 1-View Specification Cards

> **Derived Execution & Showcase View** — One-page specs built for **Tech Leads, Developers, QA, and Interview Walkthroughs**.  
> **Source of Truth (SSOT):** Full system definitions live in [`../docs/`](../docs/) and are indexed in [Main Cockpit](../docs/02-requirements-map/main-cockpit.md).  
> **External Workspaces:** [Jira Backlog (`SUB`)](https://mindyworkflows.atlassian.net/jira/software/projects/SUB/boards/2) · [Confluence Home (`98315`)](https://mindyworkflows.atlassian.net/wiki/spaces/~712020023d2d45822847ceae0a13314552bb4b/pages/98315) · [Figma Canvas](https://www.figma.com/design/csDKF8FScwZQu1Q169kB7l/-figma-1--ApproveFlow-%E2%80%94-SaaS-Subscription-Management?m=auto&t=QUePBz10uS19CFF2-6)

---

## 1. Why This Folder Exists

The [`../docs/`](../docs/) folder is organized by **document type** (Business Rules, State Models, APIs, SQL, UI States) so each rule has one single source of truth and is easy to audit (`6 US · 40 AC · 12 BR · 8 SQL · 9 UAT`). However, during a Sprint or a quick review, jumping across 7–8 files for one feature slows people down.

**`spec-cards/` solves this with a two-layer setup:**
- **Layer 1 (`../docs/`):** Source of Truth (shared rules, state machines, ERD, API, SQL).
- **Layer 2 (`spec-cards/`):** 6 **1-View Spec Cards** grouped by User Story (`US-01` to `US-06`) under 3 Capabilities. Each card puts *Context + Rules & Constraints (`BR-*`/`CON-*`) + Inline Diagrams + `IF/THEN` Logic + Contextual NFRs + Data/API + AC/UAT Checklist* on one screen so engineers can scan it in 60 seconds.

---

## 2. Spec Card Index (Grouped by 3 Capabilities)

### Capability 1 — Self-Service Upgrade ([`SUB-1`](https://mindyworkflows.atlassian.net/browse/SUB-1))

| Spec Card | Jira | Main Cockpit Slices | Key Engineering Focus | Status |
| --- | --- | --- | --- | --- |
| [**`US-01` — View Current Subscription & Plans**](US-01-view-plans.md) | [`SUB-4`](https://mindyworkflows.atlassian.net/browse/SUB-4) | `SL-UPG-01` | Read-only context (`API-01`), role-based action visibility | **Ready** |
| [**`US-02` — Preview Upgrade Quote**](US-02-preview-upgrade-quote.md) | [`SUB-5`](https://mindyworkflows.atlassian.net/browse/SUB-5) | `SL-UPG-01`, `SL-UPG-02` | `Draft / In-Memory` boundary, 15-minute TTL, Billing pricing authority | **Ready** |
| [**`US-03` — Confirm Upgrade, Pay & Activate**](US-03-confirm-pay-activate.md) | [`SUB-6`](https://mindyworkflows.atlassian.net/browse/SUB-6) | `SL-UPG-03`, `SL-UPG-04` | Idempotency, webhook verification, activation retry without double charge | **Ready** |

### Capability 2 — Scheduled Downgrade ([`SUB-2`](https://mindyworkflows.atlassian.net/browse/SUB-2))

| Spec Card | Jira | Main Cockpit Slices | Key Engineering Focus | Status |
| --- | --- | --- | --- | --- |
| [**`US-04` — Schedule & Execute Downgrade**](US-04-schedule-execute-downgrade.md) | [`SUB-7`](https://mindyworkflows.atlassian.net/browse/SUB-7) | `SL-DOWN-01`, `SL-DOWN-02`, `SL-DOWN-04` | Cycle-end headless execution (`effective_at`), Soft Enforcement, zero data loss | **Ready** |
| [**`US-05` — Cancel Scheduled Downgrade**](US-05-cancel-scheduled-downgrade.md) | [`SUB-8`](https://mindyworkflows.atlassian.net/browse/SUB-8) | `SL-DOWN-03` | Pre-effective-date cancellation, terminal `CANCELLED` state, race guard | **Ready** |

### Capability 3 — Payment Failure Recovery ([`SUB-3`](https://mindyworkflows.atlassian.net/browse/SUB-3))

| Spec Card | Jira | Main Cockpit Slices | Key Engineering Focus | Status |
| --- | --- | --- | --- | --- |
| [**`US-06` — Payment Failure Recovery**](US-06-payment-failure-recovery.md) | [`SUB-9`](https://mindyworkflows.atlassian.net/browse/SUB-9) | `SL-REC-01` → `SL-REC-04` | `SCR: N/A`, fixed 30d/720h Grace Period, processor-hosted card update | **Ready** |

---

## 3. Global Rules & System Invariants (Shared Across All 6 Cards)

1. **One Open SCR per Workspace:** A workspace can have at most one non-terminal Subscription Change Request (SCR) at a time (`SQL-02`).
2. **Payment Security Boundary:** ApproveFlow never collects or stores raw card details. Card entry and updates happen inside the Payment Processor-hosted flow (`CON-INT-01` / `DEC-BOUNDARY-01`).
3. **Zero Data Loss:** Downgrades or `RESTRICTED` access never delete customer data (`DEC-DATA-01`).
4. **Pricing Authority:** The Billing System owns all price, proration, tax/VAT, and discount calculations. ApproveFlow only requests and displays the result (`BR-PRICE-01` / `CON-ARCH-01`).
5. **Open Operational Thresholds:** Unapproved timeout, retry, and SLA numbers (`OPEN-OPS-01..03`, `OPEN-CR-02`) are clearly marked as `OPEN DECISION` in each card instead of being hardcoded.
