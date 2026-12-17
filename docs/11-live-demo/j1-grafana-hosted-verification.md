# Journey 1 · Grafana OSS and hosted Supabase

17 December 2026 ICT · **Hosted read-only preflight PASS. Provisioning and end-to-end hosted verification NOT RUN.** The restricted app login reached the demo project and confirmed the Grafana reader did not exist. Provisioning needs the authorized database operator's one-time input. [Sanitized evidence](evidence/j1-grafana-hosted/preflight.json)

## 1) Goal

Review real Journey 1 events from hosted PostgreSQL in local Grafana, using a reader scoped to exactly the five original synthetic UAT workspaces. Acceptance requires hosted write denial, cross-workspace isolation, exact trace parity for UAT-02–04, and a new fixture event appearing within ten seconds while the dashboard stays open.

## 2) Role in pipeline

The billing backend writes events and attempts. Dedicated database views expose the approved fields. Local Grafana reads those views and shows the current SCR, timeline, payment attempts and entitlement activation. The hosted datasource is separate from the verified local datasource.

## 3) Input

- The verified demo project's session pooler settings and CA from the local hosted profile. The launcher checks the exact five workspace slugs and subscription IDs before applying permissions.
- One-time database operator password through a private local file. The launcher consumes and deletes that file, generates a separate reader password and stores the reader password in the ignored owner-only `observability/grafana/.local/hosted-reader` file and Grafana's encrypted datasource settings.
- Original Human UAT correlation IDs and SCR IDs. The freshness check uses the original `member` fixture with its synthetic owner, requires Basic and no open SCR, and requests one simulated Pro quote.

## 4) Output

| Check | Status |
| --- | --- |
| Hosted endpoint and authenticated TLS to the session pooler | **PASS**, using the existing restricted runtime login and a read-only catalog query. |
| Hosted operator permission preflight | **PASS.** The catalog confirms `postgres` has `CREATEROLE`, `pg_signal_backend`, and permission to execute `pg_terminate_backend`. The operator login and actual hosted session termination have yet to be tested. |
| Defaults review | **PASS.** The catalog exposed zero `PUBLIC` grants on relations in `public`, `auth`, and `storage`, and zero `PUBLIC` execute grants on `SECURITY DEFINER` functions in `public`. PostgreSQL's database-level `PUBLIC TEMPORARY` privilege is present. It permits session-local temporary objects and confers no permission to write protected tables or persistent objects. |
| SQL and revocation rehearsal | **PASS** locally. SCRAM login, SQL to disable login and revoke selected grants, rollback, and local Grafana API provisioning with a disposable datasource passed. |
| Local verification regression | **PASS.** 20 access and configuration checks, three complete traces, repository validator and 23 Python tests. |
| Hosted reader setup, Grafana datasource and effective access checks | **NOT RUN** pending operator authentication. |
| Hosted UAT-02, UAT-03, UAT-04 and live refresh | **NOT RUN** pending hosted reader setup. |
| AP Support and Alloy/Loki live billing logs | **NOT RUN.** AP Support follows hosted verification. Alloy/Loki remains an optional extension. |

After verification passes, [open the hosted dashboard](http://127.0.0.1:3003/d/approveflow-j1-hosted) on the machine running Grafana.

## 5) Core logic

The SQL creates a `NOLOGIN` view owner subject to RLS on all six source tables, with selected columns only. The Grafana role receives schema `USAGE` and `SELECT` on five security-barrier views. The launcher verifies scope and permissions while the new login is disabled, then uses the dedicated login to test effective grants and compares actual Grafana query results against PostgreSQL base rows. [Read access](../../supabase/observability/j1-read-access.sql) · [Five-workspace scope](../../supabase/observability/j1-hosted-scope.sql)

## 6) Dependencies

Local Grafana OSS must be running and authenticated for provisioning. The hosted installer requires Node.js, `apps/web`'s `pg` dependency and the private operator input. Run `node observability/grafana/setup-hosted.mjs <one-use-operator-file>` to apply the approved SQL and collect the hosted authorization and comparison result. Run `node observability/grafana/verify-hosted-refresh.mjs <isolated-browser-runner> <private-uat-accounts-file> <screenshot-path>` after hosted trace checks pass. The browser runner starts a local build connected to the same verified demo project and launches Chrome.

Grafana uses `verify-full` and the project CA for its client connection to the hosted session pooler. The existing hosted runtime probe observed `pg_stat_ssl.ssl = false` on the separate pooler-to-database connection. [Supabase connection modes and TLS](https://supabase.com/docs/guides/database/connecting-to-postgres) · [PostgreSQL 17 default privileges](https://www.postgresql.org/docs/17/ddl-priv.html)

## 7) Failure modes

- A project, migration, fixture or grant mismatch stops provisioning. A failed setup after enabling a new reader invokes the emergency revocation SQL. Check the sanitized failure stage before retrying.
- To revoke access, use the verified project operator to execute [emergency revocation SQL](../../supabase/observability/j1-hosted-revoke.sql). It disables the login, clears the stored password, revokes view access and closes existing sessions for this login. Verify the reader has no login or grants. Remove the hosted datasource and ignored local reader secret when decommissioning.
- An empty timeline may be caused by the workspace, correlation ID or time range. Grafana query errors and cross-workspace probes measure different failures.
- If the refresh check reports a correlation ID and then fails, look up the already-created quote before generating another fixture event.
