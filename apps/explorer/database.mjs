import { lstat, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { parseEnv } from "node:util";

export const project = "xxqfbbnueaynsgfmbuqj";
export const workspaces = new Map([
  ["uat-browser-f463444a-human-activation", "UAT-04 · Activation retry"],
  ["uat-browser-f463444a-human-payment", "UAT-03 · Payment retry"],
  ["uat-browser-f463444a-human-happy", "UAT-02 · Basic → Pro"],
  ["uat-browser-f463444a-member", "UAT-01 · Member"],
  ["uat-browser-f463444a-guest", "UAT-01 · Guest"],
]);
export const eventTypes = [
  "UPGRADE_QUOTE_CREATED", "UPGRADE_CONFIRMED", "PAYMENT_FAILED", "PAYMENT_RETRIED",
  "PAYMENT_VERIFIED", "ACTIVATION_FAILED", "ENTITLEMENTS_APPLIED",
];

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const defaultWorkspace = workspaces.keys().next().value;
const queryScope = `
  from public.subscription_event e
  join public.workspace w on w.workspace_id = e.workspace_id
  join public.subscription s on s.subscription_id = e.subscription_id and s.workspace_id = w.workspace_id
  left join public.subscription_change_request r
    on r.change_request_id = e.change_request_id and r.subscription_id = e.subscription_id
    and r.correlation_id = e.correlation_id
  where w.slug = $1 and e.event_type = any($2::text[])
    and (r.change_type = 'UPGRADE' or (e.change_request_id is null and e.event_type = 'UPGRADE_QUOTE_CREATED'))
`;

export function readSelection(params) {
  const workspace = params.get("workspace") ?? defaultWorkspace;
  const correlation = params.get("correlation")?.trim().toLowerCase() || null;
  if (!workspaces.has(workspace) || (correlation && !uuid.test(correlation))) return null;
  return { workspace, correlation };
}

export function createEventReader(pool) {
  return async ({ workspace, correlation }) => {
    if (!workspaces.has(workspace) || (correlation && !uuid.test(correlation))) throw new Error("Invalid scope");
    const client = await pool.connect();
    try {
      await client.query("begin isolation level repeatable read read only");
      await client.query("set local statement_timeout = '5s'");
      const parameters = [workspace, eventTypes];
      const { rows: runs } = await client.query(
        `select e.correlation_id, max(e.occurred_at) as last_event_at, count(*)::int as event_count,
          max(r.status) as request_status
          ${queryScope}
          group by e.correlation_id
          order by max(e.event_id) desc limit 30`,
        parameters,
      );
      const selected = correlation ?? runs[0]?.correlation_id ?? null;
      const { rows: events } = await client.query(
        `select e.event_id::text, e.event_type, e.occurred_at, e.previous_state, e.new_state,
          e.change_request_id
          ${queryScope} and e.correlation_id = $3::uuid
          order by e.event_id`,
        [...parameters, selected],
      );
      return { runs, correlation: selected, events };
    } finally {
      try {
        await client.query("rollback");
        client.release();
      } catch (error) {
        client.release(error);
      }
    }
  };
}

async function readPrivate(path) {
  const info = await lstat(path);
  if (!info.isFile() || info.uid !== process.getuid() || (info.mode & 0o077)) throw new Error("Private file required");
  return readFile(path, "utf8");
}

export async function openHostedPool(password) {
  const profile = parseEnv(await readPrivate(new URL("../web/.env.hosted.local", import.meta.url)));
  const runtime = new URL(profile.APPROVEFLOW_DATABASE_URL);
  if (
    profile.SUPABASE_URL !== `https://${project}.supabase.co` ||
    runtime.protocol !== "postgresql:" ||
    !/^aws-\d+-eu-west-1\.pooler\.supabase\.com$/.test(runtime.hostname) ||
    runtime.port !== "5432" || runtime.pathname !== "/postgres" ||
    runtime.username !== `approveflow_hosted_api.${project}` ||
    runtime.searchParams.get("sslmode") !== "verify-full"
  ) throw new Error("Unexpected hosted target");

  const ca = await readPrivate(runtime.searchParams.get("sslrootcert"));
  const { Pool } = createRequire(new URL("../web/package.json", import.meta.url))("pg");
  const pool = new Pool({
    host: runtime.hostname,
    port: 5432,
    database: "postgres",
    user: `postgres.${project}`,
    password,
    ssl: { ca, rejectUnauthorized: true },
    max: 2,
    connectionTimeoutMillis: 4000,
    query_timeout: 6000,
    application_name: "approveflow_local_explorer",
  });
  pool.on("error", () => console.error("An idle Explorer database connection closed."));
  try {
    const { rows: [identity] } = await pool.query("select session_user, current_database() as database");
    if (identity.session_user !== "postgres" || identity.database !== "postgres") throw new Error("Unexpected database identity");
    return pool;
  } catch (error) {
    await pool.end();
    throw error;
  }
}
