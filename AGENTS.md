# ApproveFlow implementation guide

This repository contains an existing Confluence/Jira-derived BA baseline and the new live demo extension. Preserve the baseline folders `docs/01–08`, source manifest, original visual assets, spec cards, PoC and canonical validation checks unless an explicit requirement change is approved. Only additive compatibility changes to validation tooling are included for the web application.

Read first:
- docs/10-implementation/implementation-scope.md
- docs/09-product-design/design-system.md and screen-inventory.md
- docs/01-business-context/plan-catalogue.md
- spec-cards/README.md and relevant US-01–US-06 card
- docs/03-process-and-states/business-rules.md, state-transition-models.md and exception-matrix.md
- docs/05-data-and-integration/api-contracts.md, erd-and-data-dictionary.md and sql-invariants.md
- docs/06-validation-and-uat/uat-specification.md

Implement all three subscription journeys and focus the presentation on US-03. Distinguish verified outcomes from simulated external dependencies. Use the two official UI mockups linked in the design system for layout and interaction. Use the BA baseline for business rules. Agency content operations are proposed context and need separate requirements for new business rules. Billing belongs to the workspace. Guest approvers are not billable. The Billing System owns the quote and invoice values. Never collect real card data. Preserve one open SCR, payment idempotency, activation gating, 720-hour recovery policy, and downgrade data retention. Enforce server-side authorization and tenant isolation. Use fictional data only and never commit credentials.

Code lives in apps/web; migrations in supabase. New delivery artifacts go under docs/09–11. Record current implementation/evidence status honestly and link canonical requirement IDs. Before dependencies install in a clean full checkout, run `python3 scripts/validate_repository.py` and `python3 -m unittest discover -s tests`; then `cd apps/web && npm ci && npm run typecheck && npm test && npm run test:ui && npm run build`.
