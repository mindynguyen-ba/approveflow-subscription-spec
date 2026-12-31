import { randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Pool } from "pg";

export function localUrl(value) {
  const url = new URL(value);
  if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
    throw Error("Billing fixtures require a local Supabase stack.");
  }
  url.hostname = "127.0.0.1";
  return url;
}

export async function localSupabase() {
  const file = process.env.APPROVEFLOW_SUPABASE_STATUS_FILE;
  if (!file)
    throw Error(
      "Set APPROVEFLOW_SUPABASE_STATUS_FILE to the local CLI JSON status file.",
    );
  const result = JSON.parse(await readFile(file, "utf8"));
  const gateway = localUrl(result.API_URL);
  const database = localUrl(result.DB_URL);
  if (gateway.protocol !== "http:" || database.protocol !== "postgresql:")
    throw Error("Expected a local Supabase HTTP gateway and PostgreSQL database.");
  const api = gateway.origin;
  if (!result.ANON_KEY || !result.SERVICE_ROLE_KEY)
    throw Error("Local Supabase status is missing Auth keys.");
  return {
    api,
    database,
    anon: result.ANON_KEY,
    admin: result.SERVICE_ROLE_KEY,
  };
}

export function adminPool(local) {
  return new Pool({
    connectionString: local.database.href,
    connectionTimeoutMillis: 5000,
  });
}

export async function demoAccount(
  local,
  name,
  password = randomBytes(18).toString("hex"),
) {
  const email = `${name}-${randomUUID().slice(0, 8)}@example.com`;
  const response = await fetch(local.api + "/auth/v1/admin/users", {
    method: "POST",
    headers: {
      authorization: `Bearer ${local.admin}`,
      apikey: local.admin,
      "content-type": "application/json",
    },
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  if (!response.ok)
    throw Error(
      `Local Supabase Auth fixture creation returned HTTP ${response.status}.`,
    );
  const { id } = await response.json();
  if (!id) throw Error("Local Supabase Auth did not return a user ID.");
  return { id, email, password };
}

export async function accessToken(target, account) {
  const response = await fetch(
    target.api + "/auth/v1/token?grant_type=password",
    {
      method: "POST",
      headers: { apikey: target.anon, "content-type": "application/json" },
      body: JSON.stringify({
        email: account.email,
        password: account.password,
      }),
      redirect: "error",
      signal: AbortSignal.timeout(12_000),
    },
  );
  if (!response.ok)
    throw Error(`Supabase sign-in returned HTTP ${response.status}.`);
  const { user, access_token } = await response.json();
  if (!user?.id || !access_token)
    throw Error("Supabase sign-in did not return a session.");
  return { id: user.id, token: access_token };
}

export async function seedWorkspace(pool, slug, members) {
  const db = await pool.connect();
  try {
    await db.query("begin");
    const { workspace_id } = (
      await db.query(
        "insert into public.workspace (slug,workspace_name) values ($1,$2) returning workspace_id",
        [slug, "Studio Agency"],
      )
    ).rows[0];
    for (const { id, role } of members) {
      await db.query(
        "insert into public.workspace_membership (workspace_id,user_id,role) values ($1,$2,$3)",
        [workspace_id, id, role],
      );
    }
    const { subscription_id } = (
      await db.query(
        `
      insert into public.subscription (workspace_id,current_plan_id,status,billing_cycle_start_at,billing_cycle_end_at)
      values ($1,'TIER_BASIC','ACTIVE',now()-interval '10 days', now()+interval '20 days')
      returning subscription_id
    `,
        [workspace_id],
      )
    ).rows[0];
    await db.query(
      `
      insert into public.usage_snapshot (workspace_id,active_projects,guest_approvers,storage_gb)
      values ($1,18,8,21)
    `,
      [workspace_id],
    );
    await db.query("commit");
    return { slug, workspace_id, subscription_id };
  } catch (error) {
    await db.query("rollback");
    throw error;
  } finally {
    db.release();
  }
}
