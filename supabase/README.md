# Supabase database foundation

This folder is a **local, unexecuted** SQL foundation. The first migration creates the catalogue tables using the existing logical entity names, and `seed.sql` contains all three tiers and 19 entitlement/quota keys. It is not the complete subscription schema and no remote database has been provisioned.

Implement workspace/membership, subscription, SCR, snapshots, invoice, payment reference/attempt, entitlement activation, access transitions and audit events in later migrations according to the existing ERD and SQL invariants. Use server-only migration privileges until access policies exist. RLS is enabled and direct anon/authenticated access revoked for initial tables; use controlled server access only.

Review [logical data model](../docs/05-data-and-integration/erd-and-data-dictionary.md) and [SQL invariants](../docs/05-data-and-integration/sql-invariants.md). Do not mark database checks passed merely because a migration file exists.
