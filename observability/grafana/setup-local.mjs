import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { dashboard } from "./dashboard.mjs";
import { localWorkspaces } from "./local-fixtures.mjs";

const container = "supabase_db_approveflow-live-demo";
const localDir = new URL("./.local/", import.meta.url);
const dashboardDir = new URL("dashboards/", localDir);
const envFile = new URL("runtime.env", localDir);
const credentials = ["APPROVEFLOW_J1_GRAFANA_ADMIN_PASSWORD", "APPROVEFLOW_J1_GRAFANA_READER_PASSWORD"];

function docker(args, input) {
  try {
    return execFileSync("docker", args, {
      input, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"], timeout: 60_000,
    }).trim();
  } catch {
    throw new Error(`Local Docker operation failed at ${args[0]}. Check the local stack and compose status.`);
  }
}

function sql(statement, input) {
  return docker(["exec", "-i", container, "psql", "-X", "-U", "postgres", "-d", "postgres",
    "-v", "ON_ERROR_STOP=1", "-qAt", "-c", statement], input);
}

async function privateEnv() {
  const info = await lstat(envFile).catch((error) => {
    if (error.code !== "ENOENT") throw error;
    return null;
  });
  if (!info) return null;
  assert.ok(info.isFile() && info.uid === process.getuid() && (info.mode & 0o077) === 0,
    "Grafana credentials require an owner-only regular file.");
  const parsed = parseEnv(await readFile(envFile, "utf8"));
  assert.ok(credentials.every((key) => /^[a-f0-9]{64}$/.test(parsed[key])), "Invalid local Grafana credential file.");
  return parsed;
}

async function setup() {
  const metadata = JSON.parse(docker(["inspect", "--type", "container", container]))[0];
  assert.ok(metadata.State.Running && metadata.Config.Image.startsWith("public.ecr.aws/supabase/postgres:") &&
    metadata.NetworkSettings.Networks["approveflow-runtime-loopback"],
  "Expected the identified local Supabase container and network.");

  const scope = Object.values(localWorkspaces).sort();
  const scopeList = scope.map((slug) => `'${slug}'`).join(", ");
  const confirmed = sql(`select slug from public.workspace where slug in (${scopeList}) order by slug;`).split("\n");
  assert.deepEqual(confirmed, scope, "Expected all five existing synthetic local UAT workspaces.");

  await mkdir(dashboardDir, { recursive: true, mode: 0o755 });
  let env = await privateEnv();
  const reader = sql("select rolcanlogin from pg_roles where rolname = 'approveflow_j1_grafana';");
  if (!env) {
    assert.notEqual(reader, "t", "Local Grafana reader already exists. Recover the existing private local credential file.");
    env = Object.fromEntries(credentials.map((key) => [key, randomBytes(32).toString("hex")]));
    const lines = Object.entries(env).map(([key, value]) => `${key}=${value}`);
    await writeFile(envFile, lines.join("\n") + "\n", { mode: 0o600, flag: "wx" });
  }
  if (!reader) {
    const migration = new URL("../../supabase/observability/j1-read-access.sql", import.meta.url);
    docker(["exec", "-i", container, "psql", "-X", "-U", "postgres", "-d", "postgres",
      "-v", "ON_ERROR_STOP=1", "-f", "-"], await readFile(migration, "utf8"));
  }
  const existing = sql(`select w.slug from public.workspace w
    join approveflow_observability.workspace_scope s using (workspace_id) order by w.slug;`);
  if (!existing) {
    assert.notEqual(reader, "t", "An enabled reader must have an explicit scope.");
    sql(`insert into approveflow_observability.workspace_scope (workspace_id)
      select workspace_id from public.workspace where slug in (${scopeList});`);
  }
  const exposed = sql(`begin read only; set local role approveflow_j1_view_owner;
    select workspace from approveflow_observability.j1_workspaces order by workspace; rollback;`)
    .split("\n");
  assert.deepEqual(exposed, scope, "The Grafana reader must expose exactly the approved scope.");
  if (reader !== "t") {
    const password = env[credentials[1]];
    sql("\\password approveflow_j1_grafana", `${password}\n${password}\n`);
    sql("alter role approveflow_j1_grafana login;");
  }
  await writeFile(new URL("journey-1.json", dashboardDir), JSON.stringify(dashboard, null, 2) + "\n");
  docker(["compose", "--env-file", fileURLToPath(envFile), "-f",
    fileURLToPath(new URL("compose.yaml", import.meta.url)), "up", "-d", "--pull", "never"]);
  console.log("Local Grafana: http://127.0.0.1:3003/d/approveflow-j1");
}

setup().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
