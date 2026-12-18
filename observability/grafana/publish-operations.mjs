import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { checkGrafanaTarget, dashboardUid, datasourceUid, fixtures, grafanaApi, hostedTarget } from "./hosted-supabase.mjs";
import { withLiveSystemTrace } from "./live-system-trace.mjs";
import { lokiUid, operationsDashboard } from "./operations-dashboard.mjs";

const args = process.argv.slice(2);
const traceOnly = args.includes("--trace-only");
const [sessionPath, backupPath] = args.filter((arg) => arg !== "--trace-only");
const api = await grafanaApi(sessionPath);
const user = await api("/api/user");
assert.equal(user.status, 200, "Authenticate to local Grafana before publishing.");
const existing = await checkGrafanaTarget(api, await hostedTarget());
assert.ok(existing.datasourceExists && existing.dashboardExists, "The existing hosted PostgreSQL datasource and dashboard are required.");
const postgresHealth = await api(`/api/datasources/uid/${datasourceUid}/health`);
assert.equal(postgresHealth.status, 200, "Hosted PostgreSQL health request failed.");
assert.equal(postgresHealth.body.status, "OK", "Hosted PostgreSQL is unhealthy.");

if (!traceOnly) {
  const logSourcePath = `/api/datasources/uid/${lokiUid}`;
  let logSource = await api(logSourcePath);
  if (logSource.status === 404) {
    const registration = await api("/api/datasources", "POST", {
      uid: lokiUid, type: "loki", name: "ApproveFlow billing logs · local runtime",
      url: "http://loki:3100", access: "proxy",
    });
    assert.equal(registration.status, 200, "Could not register the local Loki datasource.");
    logSource = await api(logSourcePath);
  }
  assert.equal(logSource.status, 200);
  assert.equal(logSource.body.type, "loki");
  assert.equal(logSource.body.url, "http://loki:3100", "Unexpected endpoint for the operations Loki datasource.");
  const lokiHealth = await api(`${logSourcePath}/health`);
  assert.equal(lokiHealth.status, 200, "Grafana cannot reach Loki on the internal observability network.");
  assert.equal(lokiHealth.body.status, "OK", "Loki is unhealthy.");
}

const current = await api(`/api/dashboards/uid/${dashboardUid}`);
assert.equal(current.status, 200);
if (backupPath) {
  await writeFile(backupPath, JSON.stringify(current.body, null, 2) + "\n", { flag: "wx", mode: 0o600 });
}
const postgres = { uid: datasourceUid, type: "postgres" };
const dashboard = traceOnly ? withLiveSystemTrace(current.body.dashboard, postgres) :
  operationsDashboard({ uid: dashboardUid, postgres, workspaceSlug: fixtures["UAT-04"].slug });
dashboard.id = current.body.dashboard.id;
dashboard.version = current.body.dashboard.version;
const saved = await api("/api/dashboards/db", "POST", {
  dashboard, folderUid: current.body.meta.folderUid, overwrite: false,
  message: traceOnly ? "Update the native Live System Trace Canvas" : "Publish Subscription Operations",
});
assert.equal(saved.status, 200, "Dashboard was not saved. Check Grafana permissions and dashboard version.");
console.log(JSON.stringify({ uid: saved.body.uid, version: saved.body.version, url: saved.body.url }));
