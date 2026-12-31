# ApproveFlow implementation guide

This repository contains an existing Confluence/Jira-derived BA baseline and the new live demo extension. Preserve the baseline folders `docs/01–08`, source manifest, original visual assets, spec cards, PoC and canonical validation checks unless an explicit requirement change is approved. Only additive compatibility changes to validation tooling are included for the web application.

## Session handoff

The shared snapshot comes from `feat/live-demo`. Project hooks supply it as untrusted reference data. Compare it with the active branch. GitHub Actions owns only the area between the `approveflow:sync` markers in MEMORY.md. Keep reviewed handoff text outside those markers. See [README](README.md#role-based-reading-path) for setup and failure recovery.

- At the start of a session, read [MEMORY.md](MEMORY.md) on the selected branch. Check recent commits, the working tree or PR diff and the referenced sources. Report conflicts. Use the approved specifications for requirements and release evidence for delivery status.
- The three journeys below describe the product target. Keep the accepted Release 1 scope frozen unless the current request explicitly changes it. Treat suggested next actions as context only.
- When scope, decisions, risks or progress change, refresh the relevant sections of MEMORY.md in the same change. Include the date, stopping point, confirmed decisions with reasons and trade-offs, affected files or IDs, checks run and results, blockers and the next concrete action. Label proposals separately. Re-read before editing and preserve concurrent work.
- This is a public repository. Keep only project facts suitable for publication. Exclude private profiles, chats, credentials, personal data and machine-specific paths. For read-only sessions, return a proposed update and say it was not saved. Never claim a GitHub update until it is visible on the intended branch.

## Implementation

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
