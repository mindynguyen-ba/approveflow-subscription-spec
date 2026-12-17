# Supabase database foundation

The first migration and `seed.sql` define the existing catalogue with three plans and 19 entitlements. The second migration adds the Basic → Pro workspace membership, subscription, payment, activation and audit records. The application connects with the scoped `approveflow_runtime` database role. Local verification uses a separate fixture database session for setup and SQL evidence.

See the [local runbook and executed checks](../docs/11-live-demo/basic-to-pro-verification.md), [logical data model](../docs/05-data-and-integration/erd-and-data-dictionary.md), and [canonical SQL invariants](../docs/05-data-and-integration/sql-invariants.md). Billing recovery and scheduled downgrade remain pending runtime milestones.
