import assert from "node:assert/strict";
import { createHash, createHmac, pbkdf2Sync, randomBytes } from "node:crypto";
import { lstat, readFile, unlink } from "node:fs/promises";
import { createRequire } from "node:module";
import { parseEnv } from "node:util";
import { dashboard } from "./dashboard.mjs";
import { lokiUid, operationsDashboard } from "./operations-dashboard.mjs";

const { Client } = createRequire(new URL("../../apps/web/package.json", import.meta.url))("pg");
export const project = "xxqfbbnueaynsgfmbuqj";
export const readerRole = "approveflow_j1_grafana";
export const datasourceUid = "approveflow-j1-hosted-postgres";
export const dashboardUid = "approveflow-j1-hosted";
export const fixturePrefix = "uat-browser-f463444a-human-";
export const fixtures = {
  "UAT-02": { slug: `${fixturePrefix}happy`, subscription: "dff77455-f2cd-4ae7-8c98-cbca0b5b9ad3",
    scr: "c998ec18-3e98-4797-be63-7e1c8ab29d58", correlation: "388b142e-c0cb-45a3-90b8-54b88fe8dae2" },
  "UAT-03": { slug: `${fixturePrefix}payment`, subscription: "23daecd9-82e9-4f4e-8267-deffa310eae4",
    scr: "56f4da91-2c30-4b19-ac31-38df6be6b8ce", correlation: "7043ab17-0bc9-4e05-a0ff-9bbb20c3f8e4" },
  "UAT-04": { slug: `${fixturePrefix}activation`, subscription: "9d47d041-8765-4375-b764-6348c9d000b3",
    scr: "c47cce8b-3001-4944-a6a1-9e46084fa46a", correlation: "300c0792-529f-4355-a367-521b382e859f" },
  member: { slug: "uat-browser-f463444a-member", subscription: "7ed52061-3b32-421a-b4ba-40089d874ddb" },
  guest: { slug: "uat-browser-f463444a-guest", subscription: "49eaac72-05a4-421f-b96a-b2f1f7534fb6" },
};
export const hostedWorkspaces = Object.values(fixtures).map((fixture) => fixture.slug).sort();

export async function privateRead(path) {
  const info = await lstat(path);
  assert.ok(info.isFile() && info.uid === process.getuid() && (info.mode & 0o077) === 0, "Expected an owner-only file.");
  return readFile(path, "utf8");
}

export async function hostedTarget() {
  const profile = parseEnv(await privateRead(new URL("../../apps/web/.env.hosted.local", import.meta.url)));
  const runtime = new URL(profile.APPROVEFLOW_DATABASE_URL);
  assert.ok(
    profile.SUPABASE_URL === `https://${project}.supabase.co` &&
    runtime.protocol === "postgresql:" && runtime.username === `approveflow_hosted_api.${project}` &&
    runtime.hostname === "aws-0-eu-west-1.pooler.supabase.com" && runtime.port === "5432" &&
    runtime.pathname === "/postgres" && runtime.searchParams.get("sslmode") === "verify-full",
    "Unexpected hosted demo target.",
  );
  const ca = await privateRead(runtime.searchParams.get("sslrootcert"));
  return { profile, host: runtime.hostname, port: 5432, ca };
}

export async function connectHosted(target, role, password) {
  const client = new Client({
    host: target.host, port: target.port, database: "postgres",
    user: `${role}.${project}`, password,
    ssl: { ca: target.ca, rejectUnauthorized: true },
    connectionTimeoutMillis: 8_000, query_timeout: 18_000,
    application_name: "approveflow_j1_grafana_hosted_check",
  });
  try {
    await client.connect();
    const { rows: [identity] } = await client.query(`
      select session_user as role, current_database() as database, ssl
      from pg_stat_ssl where pid = pg_backend_pid()
    `);
    // The authenticated TLS boundary is the session pooler endpoint. pg_stat_ssl describes its separate backend socket.
    assert.ok(client.connection.stream.encrypted && client.connection.stream.authorized, "Verified pooler TLS is required.");
    assert.equal(identity.role, role, "Unexpected PostgreSQL login role.");
    assert.equal(identity.database, "postgres", "Unexpected PostgreSQL database.");
    client.poolerBackendUsesTls = identity.ssl;
    return client;
  } catch (error) {
    await client.end().catch(() => {});
    throw error;
  }
}

export async function takeOperatorPassword(path) {
  const password = await privateRead(path);
  await unlink(path);
  assert.ok(password.length, "The database operator password is empty.");
  return password;
}

export function scramVerifier(password) {
  // The generated password is ASCII hex. PostgreSQL accepts this SCRAM verifier without receiving the cleartext.
  assert.match(password, /^[0-9a-f]{64}$/);
  const salt = randomBytes(16);
  const iterations = 4096;
  const salted = pbkdf2Sync(password, salt, iterations, 32, "sha256");
  const client = createHmac("sha256", salted).update("Client Key").digest();
  const stored = createHash("sha256").update(client).digest("base64");
  const server = createHmac("sha256", salted).update("Server Key").digest("base64");
  return `SCRAM-SHA-256$${iterations}:${salt.toString("base64")}$${stored}:${server}`;
}

export async function grafanaApi(sessionPath) {
  let auth;
  if (sessionPath) {
    const cookie = (await privateRead(sessionPath)).trim();
    assert.ok(/^grafana_session=[a-zA-Z0-9_-]+$/u.test(cookie), "Expected a local Grafana session cookie.");
    auth = { cookie };
  } else {
    const env = parseEnv(await privateRead(new URL("./.local/runtime.env", import.meta.url)));
    auth = { authorization: "Basic " + Buffer.from("admin:" + env.APPROVEFLOW_J1_GRAFANA_ADMIN_PASSWORD).toString("base64") };
  }
  return async (path, method = "GET", body) => {
    const response = await fetch("http://127.0.0.1:3003" + path, {
      method, headers: { ...auth, ...(body && { "content-type": "application/json" }) },
      ...(body && { body: JSON.stringify(body) }), redirect: "error", signal: AbortSignal.timeout(15_000),
    });
    return { status: response.status, body: await response.json() };
  };
}

export async function checkGrafanaTarget(api, target) {
  const datasource = await api(`/api/datasources/uid/${datasourceUid}`);
  if (datasource.status !== 404) {
    assert.equal(datasource.status, 200);
    assert.equal(datasource.body.url, `${target.host}:${target.port}`);
    assert.equal(datasource.body.user, `${readerRole}.${project}`);
    assert.equal(datasource.body.jsonData?.sslmode, "verify-full");
  }
  const existingDashboard = await api(`/api/dashboards/uid/${dashboardUid}`);
  assert.ok([200, 404].includes(existingDashboard.status), "Hosted dashboard UID could not be checked.");
  return { datasourceExists: datasource.status === 200, dashboardExists: existingDashboard.status === 200,
    folderUid: existingDashboard.body.meta?.folderUid };
}

export async function configureGrafana(api, target, password, existing) {
  const datasource = { uid: datasourceUid, type: "postgres" };
  const response = await api(existing.datasourceExists ? `/api/datasources/uid/${datasourceUid}` : "/api/datasources",
    existing.datasourceExists ? "PUT" : "POST", {
      ...datasource, name: "ApproveFlow J1 PostgreSQL hosted demo", access: "proxy",
      url: `${target.host}:${target.port}`, user: `${readerRole}.${project}`,
      jsonData: { database: "postgres", sslmode: "verify-full", tlsConfigurationMethod: "file-content",
        postgresVersion: 1700, maxOpenConns: 2, maxIdleConns: 1, maxIdleConnsAuto: false, connMaxLifetime: 900 },
      secureJsonData: { password, tlsCACert: target.ca },
    });
  assert.equal(response.status, 200, "Hosted PostgreSQL datasource registration failed.");
  const health = await api(`/api/datasources/uid/${datasourceUid}/health`);
  assert.equal(health.status, 200, "Hosted Grafana PostgreSQL datasource health failed.");
  assert.equal(health.body.status, "OK", "Hosted Grafana health did not report OK.");

  const local = await api(`/api/dashboards/uid/${dashboard.uid}`);
  assert.equal(local.status, 200, "The verified local dashboard must remain available.");
  const logSource = await api(`/api/datasources/uid/${lokiUid}`);
  assert.ok([200, 404].includes(logSource.status), "Local Loki datasource could not be checked.");
  let config;
  if (logSource.status === 200) {
    config = operationsDashboard({ uid: dashboardUid, postgres: datasource, workspaceSlug: fixtures["UAT-04"].slug });
  } else {
    config = structuredClone(dashboard);
    config.uid = dashboardUid;
    config.title = "ApproveFlow · Journey 1 (hosted demo)";
    config.tags = ["approveflow", "journey-1", "hosted-demo"];
    config.time = { from: "now-7d", to: "now" };
    for (const panel of config.panels) {
      panel.datasource = datasource;
      for (const query of panel.targets) query.datasource = datasource;
    }
    config.templating.list.find((item) => item.type === "query").datasource = datasource;
  }
  const saved = await api("/api/dashboards/db", "POST", {
    dashboard: config, folderUid: existing.folderUid ?? local.body.meta.folderUid, overwrite: existing.dashboardExists,
  });
  assert.equal(saved.status, 200, "Hosted dashboard save failed.");
  return { datasource: datasourceUid, dashboard: dashboardUid, sslmode: "verify-full" };
}
