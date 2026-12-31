import assert from "node:assert/strict";
import { lstat, readFile } from "node:fs/promises";
import { isAbsolute } from "node:path";
import { parseEnv } from "node:util";
import { Pool } from "pg";

async function readPrivateFile(path) {
  assert.ok(typeof path === "string" && isAbsolute(path), "Use an absolute private file path.");
  const stat = await lstat(path);
  assert.ok(stat.isFile() && stat.uid === process.getuid() && (stat.mode & 0o777) === 0o600,
    "Hosted fixture inputs must be owner-only regular files.");
  return readFile(path, "utf8");
}

export async function hostedVerification() {
  const input = await readPrivateFile(process.env.APPROVEFLOW_HOSTED_FIXTURE_FILE);
  let config;
  try {
    config = JSON.parse(input);
  } catch {
    throw new Error("Invalid hosted fixture configuration.");
  }
  const profile = parseEnv(await readPrivateFile(config.profileFile));
  assert.ok(URL.canParse(profile.APPROVEFLOW_DATABASE_URL), "Invalid hosted database connection configuration.");
  const db = new URL(profile.APPROVEFLOW_DATABASE_URL);
  const projectRef = config.projectRef;
  assert.ok(URL.canParse(config.appOrigin), "Invalid loopback app origin.");
  const app = new URL(config.appOrigin);
  assert.ok(/^[a-z0-9]{20}$/.test(projectRef) &&
    profile.SUPABASE_URL === `https://${projectRef}.supabase.co` &&
    /^sb_publishable_[\w-]+$/.test(profile.SUPABASE_PUBLISHABLE_KEY) &&
    db.protocol === "postgresql:" && db.port === "5432" &&
    /^aws-\d+-[a-z0-9-]+\.pooler\.supabase\.com$/.test(db.hostname) &&
    db.pathname === "/postgres" && db.username === `approveflow_hosted_api.${projectRef}` &&
    db.searchParams.get("sslmode") === "verify-full",
  "Hosted Auth and restricted runtime configuration must identify the approved project.");
  assert.ok(app.protocol === "http:" && app.hostname === "127.0.0.1" &&
    app.port && app.href === `${app.origin}/`, "Use a dedicated loopback app origin.");
  assert.ok(profile.APPROVEFLOW_QUOTE_SECRET?.length >= 32 &&
    profile.DEMO_CALLBACK_SECRET?.length >= 32 &&
    profile.APPROVEFLOW_QUOTE_SECRET !== profile.DEMO_CALLBACK_SECRET,
  "Configure distinct signing secrets in the private hosted profile.");
  assert.ok(/^uat-activation-[a-z0-9-]+$/.test(config.activationSlug) &&
    Array.isArray(config.accounts) && config.accounts.length === 2 &&
    config.accounts.every(({ email, password }) => /^[a-z0-9-]+@example\.com$/.test(email) && password?.length >= 24),
  "Use two synthetic fixture identities and a dedicated activation workspace.");
  assert.ok(config.testInterruptedActivation !== true || config.freshHappyWorkspace === true,
    "Use a fresh synthetic workspace for hosted failure recovery verification.");
  const password = await readPrivateFile(config.operatorPasswordFile);
  assert.ok(password.length > 0, "Database operator password is missing.");
  const pool = new Pool({
    host: db.hostname, port: 5432, database: "postgres", user: `postgres.${projectRef}`, password,
    ssl: { ca: await readPrivateFile(db.searchParams.get("sslrootcert")), rejectUnauthorized: true },
    max: 3, connectionTimeoutMillis: 10_000, query_timeout: 20_000,
  });
  return {
    api: profile.SUPABASE_URL, anon: profile.SUPABASE_PUBLISHABLE_KEY, app: app.origin, pool,
    accounts: config.accounts, activationSlug: config.activationSlug,
    quoteSecret: profile.APPROVEFLOW_QUOTE_SECRET, callbackSecret: profile.DEMO_CALLBACK_SECRET,
    freshHappyWorkspace: config.freshHappyWorkspace === true,
    testInterruptedActivation: config.testInterruptedActivation === true,
    runtimeDatabase: db.href,
  };
}
