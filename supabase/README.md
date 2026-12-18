# Supabase database foundation

The catalogue migration and `seed.sql` define three plans with 19 entitlements per plan. The Journey 1 runtime migrations add workspace billing, payments, activation records, retry idempotency, and durable callback outcomes. The hosted demo ledger has the four migrations through `20261217000100`. The latest activation and callback migration is present in the working tree and needs to be included in the release candidate. [Hosted ledger and verification](../docs/11-live-demo/j1-hosted-migration.md)

The application uses `approveflow_runtime` with membership checks at the API boundary. The dedicated Grafana reader has a separate five-workspace scope through reviewed views. [Hosted reader verification](../docs/11-live-demo/j1-grafana-hosted-verification.md)

See the [local runbook and executed checks](../docs/11-live-demo/basic-to-pro-verification.md), [logical data model](../docs/05-data-and-integration/erd-and-data-dictionary.md), and [canonical SQL invariants](../docs/05-data-and-integration/sql-invariants.md). Recurring payment recovery and scheduled downgrade remain pending runtime milestones. [Day 3 checklist](../docs/11-live-demo/day-3-pre-release.md)
