import { randomBytes } from "node:crypto";
import { access, writeFile } from "node:fs/promises";
import {
  localSupabase,
  adminPool,
  demoAccount,
  seedWorkspace,
} from "./local-billing-fixtures.mjs";

const local = await localSupabase();
const envFile = new URL("../.env.local", import.meta.url);
if (
  await access(envFile).then(
    () => true,
    () => false,
  )
)
  throw Error("Local billing setup preserves the existing .env.local.");
const pool = adminPool(local);
try {
  if (
    (
      await pool.query(
        "select 1 from public.workspace where slug = 'studio-agency'",
      )
    ).rowCount
  ) {
    throw Error(
      "Studio Agency already exists in this local database. Preserve the existing fixture and credentials.",
    );
  }
  const actor = await demoAccount(local, "studio-owner");
  const guest = await demoAccount(local, "studio-guest");
  const browserActor = await demoAccount(local, "browser-review");
  await seedWorkspace(pool, "studio-agency", [
    { ...actor, role: "OWNER" },
    { ...guest, role: "GUEST" },
  ]);
  await seedWorkspace(pool, "ui-verification", [
    { ...browserActor, role: "OWNER" },
  ]);
  const login = "approveflow_local_api";
  const password = randomBytes(24).toString("hex");
  const alreadyExists =
    (await pool.query("select 1 from pg_roles where rolname = $1", [login]))
      .rowCount > 0;
  // Role name is a fixed literal and the generated password contains only hex.
  await pool.query(
    `${alreadyExists ? "alter" : "create"} role ${login} login noinherit password '${password}'`,
  );
  await pool.query(`grant approveflow_runtime to ${login}`);
  const database = new URL(local.database);
  database.username = login;
  database.password = password;
  const env = {
    SUPABASE_URL: local.api,
    SUPABASE_PUBLISHABLE_KEY: local.anon,
    APPROVEFLOW_DATABASE_URL: database.href,
    APPROVEFLOW_APP_ORIGIN: "http://127.0.0.1:3000",
    APPROVEFLOW_DEMO_BILLING: "1",
    APPROVEFLOW_QUOTE_SECRET: randomBytes(32).toString("hex"),
    DEMO_CALLBACK_SECRET: randomBytes(32).toString("hex"),
    APPROVEFLOW_DEMO_VAT_BPS: "1000",
    APPROVEFLOW_DEMO_FAIL_FIRST_ACTIVATION_WORKSPACE: "uat-activation-failure",
    APPROVEFLOW_LOCAL_OWNER_EMAIL: actor.email,
    APPROVEFLOW_LOCAL_OWNER_PASSWORD: actor.password,
    APPROVEFLOW_LOCAL_BROWSER_EMAIL: browserActor.email,
    APPROVEFLOW_LOCAL_BROWSER_PASSWORD: browserActor.password,
  };
  await writeFile(
    envFile,
    Object.entries(env)
      .map(([name, value]) => `${name}=${value}`)
      .join("\n") + "\n",
    {
      flag: "wx",
      mode: 0o600,
    },
  );
  console.log(
    "Studio Agency and browser review fixtures seeded. Local sign-in details are in apps/web/.env.local.",
  );
} finally {
  await pool.end();
}
