# ApproveFlow · Grafana OSS local

## 1) Goal

Review Journey 1 execution using the committed PostgreSQL timeline, its correlation ID, the current subscription change request (SCR), payment attempts and activation attempts. The dashboard is available at [127.0.0.1:3003](http://127.0.0.1:3003/d/approveflow-j1).

## 2) Role in pipeline

The existing Customer App and billing backend write Journey 1 events to PostgreSQL. Grafana reads the approved projections as an operator-facing tool. The implementation runs in a separate Docker Compose project on loopback.

## 3) Input

Use the existing local Supabase stack `approveflow-live-demo` and Docker network `approveflow-runtime-loopback`, with the approved billing migrations through `20261217000100`. The five local Journey 1 workspaces are declared in [local-fixtures.mjs](local-fixtures.mjs). Run from the repository root:

```sh
node observability/grafana/setup-local.mjs
```

The launcher applies the separate local SQL once, checks workspace scope, provisions the reader password and starts the pinned Grafana image. It expects the image to be available locally. Grafana admin signs in as `admin` with the value of `APPROVEFLOW_J1_GRAFANA_ADMIN_PASSWORD` in the owner-only `.local/runtime.env`. The Grafana admin password and the database reader password have separate uses.

## 4) Output

Select a UAT workspace and enter a correlation UUID, or use `latest`. The selected time range identifies a run. The timeline then shows that run's full history, oldest event first. Panels show current SCR and plan, the transaction timeline, payment attempts and entitlement activations. The displayed time is ICT in 24-hour format and auto-refresh defaults to five seconds.

After local UAT traces exist, the access and data comparison can be repeated:

```sh
(
  umask 077
  verify_status_file=$(mktemp)
  trap 'rm -f "$verify_status_file"' EXIT
  supabase status -o json > "$verify_status_file"
  APPROVEFLOW_SUPABASE_STATUS_FILE="$verify_status_file" node observability/grafana/verify-local.mjs
)
```

The verifier reads the completed traces and checks reader privileges with rollback. [Verification evidence](../../docs/11-live-demo/j1-grafana-local-verification.md)

## 5) Core logic

Grafana selects a run from the bounded workspace/time query and uses its correlation ID to read separately scoped PostgreSQL views. Independent panels keep payment and activation rows separate, so a retry never multiplies the displayed event count.

## 6) Dependencies

Docker Desktop, Docker Compose, Node.js, the existing Supabase local stack and the `pg` dependency in `apps/web`. The digest pins the locally verified Grafana 13.4.0 image. The local PostgreSQL connection stays on the Docker network. See the [hosted demo procedure and results](../../docs/11-live-demo/j1-grafana-hosted-verification.md) for the separate hosted datasource.

## 7) Failure modes

- If the launcher finds an enabled reader without its local credential file, recover the file or authorize a coordinated local rotation. Existing secrets are kept on repeated setup.
- If the schema or fixtures are missing, verify the local target and apply the approved baseline setup before rerunning. The launcher checks the exact local container and workspace scope.
- If the dashboard shows an empty result, widen the time range or check the workspace and correlation UUID. Query errors are reported separately by Grafana.
- The Compose project can be stopped with `docker compose --env-file observability/grafana/.local/runtime.env -f observability/grafana/compose.yaml stop`. The data volume and PostgreSQL evidence remain available when the project starts again.

## Subscription Operations

The hosted dashboard UID provides the full monitoring and investigation layout and the Live System Trace kiosk view. See the [approved dashboard JSON](../../docs/11-live-demo/baselines/j1-subscription-operations.json) and [restore guide, viewing links, and evidence](../../docs/11-live-demo/j1-subscription-operations.md).
