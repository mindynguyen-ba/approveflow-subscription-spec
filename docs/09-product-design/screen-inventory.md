# Screen inventory

| Area | Screen | Initial foundation | Target behavior |
| --- | --- | --- | --- |
| Agency | Overview, client selector | Sample navigation | Real entitled usage |
| Agency | All content, approvals, calendar | Read-only sample table, board, chronological schedule, filters and detail | Content CRUD and moderation require separate requirements |
| Client | Overview, Strategy & Plan | Fictional goals, audience, message, pillars, campaign plan | Strategy editing requires separate requirements |
| Client | Campaigns, projects, content | Sample lists | Persistent relationships and contextual gating |
| Workspace | PLN-01 Subscription & Billing | Catalogue and illustrative usage; read-only transition review | US-01, contextual valid actions by permission/state |
| Upgrade | UPG-02 Upgrade Preview | Not implemented | Authoritative pricing quote and expiry |
| Upgrade | UPG-03 Payment & Activation Outcome | Not implemented | Pending, payment failure, activation pending, applied, activation failed, retries |
| Downgrade | DNG-02 Impact Review | Illustrative cap warning only | Authoritative usage check, effective date, confirmation |
| Downgrade | DNG-03 Scheduled State | Not implemented | Persistent banner, cancel, applied, execution failure |
| Recovery | REC-01 Grace Period Overview | Not implemented | 720h recovery window and overdue invoices |
| Recovery | REC-02 Processor-hosted Payment Update | Not implemented | Hosted test-adapter interface; never card data |
| Recovery | REC-03 Payment Retry & Processing | Not implemented | Verified outcome, retry failure |
| Recovery | REC-04 Restriction & Restoration | Not implemented | Read-only, restoration pending/failure/completion |
| Portfolio | System Explorer | Spec reference only; no invented execution events | Real event timeline and state changes |
| Portfolio | AI Copilot | Not implemented | Read-only grounded answers with source references |

Use the canonical full state IDs in code mappings and evidence, not as end-user-facing labels. All default, loading, blocked, expired, failed and success states from [UI State Specifications](../04-specifications/ui-state-specs.md) must be covered in completed implementation.
