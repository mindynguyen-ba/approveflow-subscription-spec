import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import { adminPool, localSupabase } from "../../apps/web/scripts/local-billing-fixtures.mjs";
import { compareGrafana, verifyAccess } from "./verify-data.mjs";
import { localWorkspaces } from "./local-fixtures.mjs";

const { Client } = createRequire(new URL("../../apps/web/package.json", import.meta.url))("pg");
const grafana = "http://127.0.0.1:3003";
const evidence = { result: "FAIL", access: [], traces: [] };
const local = await localSupabase();
assert.equal(local.api, "http://127.0.0.1:54321");
assert.equal(local.database.host + local.database.pathname, "127.0.0.1:54322/postgres");
const secrets = parseEnv(await readFile(new URL(".local/runtime.env", import.meta.url), "utf8"));
const reader = new Client({
  host: "127.0.0.1", port: 54322, database: "postgres", user: "approveflow_j1_grafana",
  password: secrets.APPROVEFLOW_J1_GRAFANA_READER_PASSWORD, max: 2, connectionTimeoutMillis: 5_000,
});
const admin = adminPool(local);
try {
  await reader.connect();
  await verifyAccess(reader, admin, localWorkspaces, evidence);
  const unauthenticated = await fetch(`${grafana}/api/dashboards/uid/approveflow-j1`, { signal: AbortSignal.timeout(5000) });
  assert.equal(unauthenticated.status, 401);
  evidence.access.push({ check: "Anonymous Grafana dashboard API", result: "PASS", http_status: 401 });
  const auth = "Basic " + Buffer.from("admin:" + secrets.APPROVEFLOW_J1_GRAFANA_ADMIN_PASSWORD).toString("base64");
  const api = async (path, method = "GET", body) => {
    const response = await fetch(grafana + path, { method,
      headers: { authorization: auth, ...(body && { "content-type": "application/json" }) },
      ...(body && { body: JSON.stringify(body) }), signal: AbortSignal.timeout(15_000),
    });
    return { status: response.status, body: await response.json() };
  };
  await compareGrafana(api, admin, { datasourceUid: "approveflow-j1-postgres", dashboardUid: "approveflow-j1",
    workspaces: localWorkspaces, evidence });
  evidence.result = "PASS";
} catch (error) {
  const code = /^[\dA-Z]{5}$/.test(error.code ?? "") ? error.code : undefined;
  const check = error.name === "AssertionError" ? error.message.split("\n")[0] : "Local integration did not complete.";
  evidence.failure = { check, ...(code && { code }) };
  process.exitCode = 1;
} finally {
  await Promise.all([reader.end(), admin.end()]);
  console.log(JSON.stringify(evidence, null, 2));
}
