# Journey 1 · Grafana OSS and hosted Supabase

17 December 2026 ICT · **Hosted Grafana verification PASS.** Local Grafana read the five approved UAT workspaces through the dedicated hosted reader. The three original traces matched PostgreSQL, and one new fixture event appeared in the open dashboard in **1,658 ms**. [Open hosted dashboard](http://127.0.0.1:3003/d/approveflow-j1-hosted) · [Preflight](evidence/j1-grafana-hosted/preflight.json) · [Hosted authorization and trace results](evidence/j1-grafana-hosted/hosted-verification.json) · [Refresh evidence](evidence/j1-grafana-hosted/hosted-refresh.json) · [Screenshot](evidence/j1-grafana-hosted/grafana-hosted-refresh.png)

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
| Hosted reader setup, Grafana datasource and effective access checks | **PASS**. All 20 checks passed. The dedicated reader and dashboard dropdown returned exactly five workspaces. The reader could not see a known separate workspace in the SCR, timeline, payment or activation views. Raw table access, persistent writes, role assumption and anonymous dashboard access were denied. |
| UAT-02 · Basic → Pro | **PASS**. Four events, one successful payment and one applied activation. Correlation `388b142e-c0cb-45a3-90b8-54b88fe8dae2`. |
| UAT-03 · Payment retry | **PASS**. Six events with the same SCR, one failed and one successful payment, and one applied activation. Correlation `7043ab17-0bc9-4e05-a0ff-9bbb20c3f8e4`. |
| UAT-04 · Activation retry | **PASS**. Five events with the same SCR, one successful payment, and failed then applied activation attempts. Correlation `300c0792-529f-4355-a367-521b382e859f`. |
| Auto-refresh | **PASS**. The Member fixture produced one `UPGRADE_QUOTE_CREATED` event (`120`) and Grafana received it after **1,658 ms** on its 5-second polling interval. The UI showed `QUOTE_ONLY` on the existing page. No SCR, payment attempt or activation was created. |
| Hosted emergency revoke and Alloy/Loki live billing logs | **NOT RUN** for hosted revocation, which was rehearsed with rollback on local PostgreSQL. Technical logging is a separate extension. |

The first browser attempt timed out before producing a quote. A read-only check found zero new events in the fixture before retry. The browser checker now accepts Grafana query URLs with query-string parameters and checks PostgreSQL for an existing quote before sending one.

## 5) Core logic

The SQL creates a `NOLOGIN` view owner subject to RLS on all six source tables, with selected columns only. The Grafana role receives schema `USAGE` and `SELECT` on five security-barrier views. The launcher verifies scope and permissions while the new login is disabled, then uses the dedicated login to test effective grants and compares actual Grafana query results against PostgreSQL base rows. [Read access](../../supabase/observability/j1-read-access.sql) · [Five-workspace scope](../../supabase/observability/j1-hosted-scope.sql)

## 6) Dependencies

Local Grafana OSS must be running and authenticated for provisioning. The hosted installer requires Node.js, `apps/web`'s `pg` dependency and the private operator input. Run `node observability/grafana/setup-hosted.mjs <one-use-operator-file>` to apply the approved SQL and collect the hosted authorization and comparison result. Run `node observability/grafana/verify-hosted-refresh.mjs <isolated-browser-runner> <private-uat-accounts-file> <verification-start-utc> <screenshot-path>` after hosted trace checks pass. Keep the same UTC timestamp across retries to detect a prior quote. The browser runner starts a local build connected to the same verified demo project and launches Chrome.

Grafana uses `verify-full` and the project CA for its client connection to the hosted session pooler. The existing hosted runtime probe observed `pg_stat_ssl.ssl = false` on the separate pooler-to-database connection. [Supabase connection modes and TLS](https://supabase.com/docs/guides/database/connecting-to-postgres) · [PostgreSQL 17 default privileges](https://www.postgresql.org/docs/17/ddl-priv.html)

## 7) Failure modes

- A project, migration, fixture or grant mismatch stops provisioning. A failed setup after enabling a new reader invokes the emergency revocation SQL. Check the sanitized failure stage before retrying.
- To revoke access, use the verified project operator to execute [emergency revocation SQL](../../supabase/observability/j1-hosted-revoke.sql). It disables the login, clears the stored password, revokes view access and closes existing sessions for this login. Verify the reader has no login or grants. Remove the hosted datasource and ignored local reader secret when decommissioning.
- An empty timeline may be caused by the workspace, correlation ID or time range. Grafana query errors and cross-workspace probes measure different failures.
- If the refresh check reports a correlation ID and then fails, look up the already-created quote before generating another fixture event.
