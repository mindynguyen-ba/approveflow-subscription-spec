import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { checkGrafanaTarget, configureGrafana, connectHosted, dashboardUid, datasourceUid, fixtures, grafanaApi,
  hostedTarget, hostedWorkspaces, privateRead, readerRole, scramVerifier, takeOperatorPassword } from "./hosted-supabase.mjs";
import { compareGrafana, verifyAccess } from "./verify-data.mjs";

const paths = new URL("../../supabase/observability/", import.meta.url);
const readerSecret = new URL("./.local/hosted-reader", import.meta.url);
const allowed = ["j1_activations", "j1_payments", "j1_requests", "j1_timeline", "j1_workspaces"];
const workspaces = Object.fromEntries(Object.entries(fixtures).map(([key, value]) => [key, value.slug]));
const evidence = { result: "FAIL", checks: [], access: [], traces: [] };

async function preflight(admin) {
  const { rows: ledger } = await admin.query("select version from supabase_migrations.schema_migrations order by version");
  for (const version of ["20261215000100", "20261216000100", "20261216000200", "20261217000100"]) {
    assert.ok(ledger.some((entry) => entry.version === version), "Hosted billing migration ledger is incomplete.");
  }
  const { rows: workspaces } = await admin.query(`
    select w.slug, s.subscription_id
    from public.workspace w join public.subscription s using (workspace_id)
    where w.slug = any($1::text[]) order by w.slug`, [hostedWorkspaces]);
  const expected = Object.values(fixtures).map(({ slug, subscription }) => ({ slug, subscription_id: subscription }))
    .sort((a, b) => a.slug.localeCompare(b.slug, "en"));
  assert.deepEqual(workspaces, expected, "Expected the five original hosted Human UAT subscriptions.");
  const { rows: rls } = await admin.query(`
    select c.relname, c.relrowsecurity from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname in ('workspace','subscription','subscription_event',
      'subscription_change_request','payment_attempt','entitlement_activation')`);
  assert.ok(rls.length === 6 && rls.every((row) => row.relrowsecurity), "All six source tables must have RLS enabled.");
  evidence.checks.push({ check: "Target and TLS, billing ledger, protected source tables and original workspace fixtures",
    result: "PASS", workspaces: workspaces.length, poolerBackendUsesTls: admin.poolerBackendUsesTls,
    migrationVersions: ledger.map((row) => row.version) });
}

async function boundary(admin) {
  const { rows: roles } = await admin.query(`
    select rolname, rolcanlogin, not (rolsuper or rolinherit or rolcreaterole or rolcreatedb or rolreplication or rolbypassrls) as restricted
    from pg_roles where rolname in ('approveflow_j1_view_owner', 'approveflow_j1_grafana')`);
  assert.ok(roles.length === 2 && roles.every((row) => row.restricted), "Unexpected observability role attributes.");
  const owner = roles.find((row) => row.rolname === "approveflow_j1_view_owner");
  assert.equal(owner.rolcanlogin, false, "Observation view owner must be NOLOGIN.");
  const { rows: membership } = await admin.query(`
    select pg_has_role('approveflow_j1_grafana', oid, 'MEMBER') as inherited
    from pg_roles where rolname in ('approveflow_j1_view_owner','approveflow_runtime','service_role','postgres')`);
  assert.ok(membership.length === 4 && membership.every((row) => !row.inherited), "Grafana may not assume a privileged role.");
  const { rows: views } = await admin.query(`
    select c.relname, r.rolname as owner, coalesce(c.reloptions, '{}') @> array['security_barrier=true'] as barrier,
      has_table_privilege('approveflow_j1_grafana', c.oid, 'SELECT') as readable,
      has_table_privilege('approveflow_j1_grafana', c.oid, 'INSERT,UPDATE,DELETE,TRUNCATE') as writable
    from pg_class c join pg_namespace n on n.oid = c.relnamespace join pg_roles r on r.oid = c.relowner
    where n.nspname = 'approveflow_observability' and c.relkind = 'v' order by c.relname`);
  assert.deepEqual(views.map((row) => row.relname), allowed, "Unexpected observability views.");
  assert.ok(views.every((row) => row.owner === owner.rolname && row.barrier && row.readable && !row.writable),
    "Expected only SELECT on the reviewed security barrier views.");
  const { rows: [acl] } = await admin.query(`
    select
      (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname in ('public','auth','storage') and c.relkind in ('r','p','v','m','f')
         and (has_any_column_privilege('approveflow_j1_grafana', c.oid, 'SELECT,INSERT,UPDATE,REFERENCES')
           or has_table_privilege('approveflow_j1_grafana', c.oid, 'DELETE,TRUNCATE,TRIGGER'))) as exposed,
      (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.prosecdef
         and has_function_privilege('approveflow_j1_grafana', p.oid, 'EXECUTE')) as definer,
      has_table_privilege('approveflow_j1_grafana','approveflow_observability.workspace_scope','SELECT,INSERT,UPDATE,DELETE,TRUNCATE') as scope_access,
      has_schema_privilege('approveflow_j1_grafana','public','CREATE') as public_create,
      has_schema_privilege('approveflow_j1_grafana','approveflow_observability','CREATE') as observation_create`);
  assert.deepEqual(acl, { exposed: 0, definer: 0, scope_access: false, public_create: false, observation_create: false },
    "Found unexpected privileges for the dedicated reader.");
  await admin.query("set local role approveflow_j1_view_owner");
  const { rows: visible } = await admin.query("select workspace from approveflow_observability.j1_workspaces order by workspace");
  await admin.query("reset role");
  assert.deepEqual(visible.map((row) => row.workspace), hostedWorkspaces, "View owner sees an unexpected workspace scope.");
  evidence.checks.push({ check: "Isolated role and five SELECT-only projections", result: "PASS",
    loginAlreadyEnabled: roles.find((row) => row.rolname === readerRole).rolcanlogin });
  return roles.find((row) => row.rolname === readerRole).rolcanlogin;
}

async function migrationBody(name) {
  const sql = await readFile(new URL(name, paths), "utf8");
  assert.match(sql, /^begin;$/m);
  assert.match(sql, /^commit;$/m);
  return sql.replace(/^begin;$/m, "").replace(/^commit;$/m, "");
}

async function setup(passwordPath) {
  let admin, reader;
  let activated = false;
  let stage = "preflight";
  try {
    const target = await hostedTarget();
    const api = await grafanaApi();
    const existing = await checkGrafanaTarget(api, target);
    const adminPassword = await takeOperatorPassword(passwordPath);
    admin = await connectHosted(target, "postgres", adminPassword);
    await preflight(admin);

    const { rows: [objectsPresent] } = await admin.query(`
      select to_regnamespace('approveflow_observability') is not null as schema,
        exists(select from pg_roles where rolname = 'approveflow_j1_view_owner') as owner,
        exists(select from pg_roles where rolname = 'approveflow_j1_grafana') as reader,
        (select rolcanlogin from pg_roles where rolname = 'approveflow_j1_grafana') as enabled`);
    assert.ok([objectsPresent.owner, objectsPresent.reader].every((present) => present === objectsPresent.schema),
      "A partial hosted installation needs separate review.");
    stage = "scope and least privilege";
    await admin.query("begin");
    let alreadyEnabled;
    try {
      if (!objectsPresent.schema) {
        await admin.query(await migrationBody("j1-read-access.sql"));
        await admin.query(await migrationBody("j1-hosted-scope.sql"));
      } else if (!objectsPresent.enabled) {
        const projections = allowed.map((name) => `approveflow_observability.${name}`).join(", ");
        await admin.query(`grant usage on schema approveflow_observability to approveflow_j1_grafana;
          grant select on ${projections} to approveflow_j1_grafana;`);
      }
      alreadyEnabled = await boundary(admin);
      assert.ok(objectsPresent.schema || !alreadyEnabled, "The newly created login must still be locked.");
      await admin.query("commit");
    } catch (error) {
      await admin.query("rollback");
      throw error;
    }

    stage = "reader login";
    const password = await privateRead(readerSecret).catch(async (error) => {
      if (error.code !== "ENOENT") throw error;
      assert.equal(alreadyEnabled, false, "An existing reader needs its original private credential.");
      const generated = randomBytes(32).toString("hex");
      await writeFile(readerSecret, generated, { mode: 0o600, flag: "wx" });
      return generated;
    });
    if (!alreadyEnabled) {
      const verifier = scramVerifier(password);
      await admin.query(`alter role approveflow_j1_grafana login connection limit 4 password '${verifier}'`);
      activated = true;
    }
    reader = await connectHosted(target, readerRole, password);
    const { rows: visible } = await reader.query("select workspace from approveflow_observability.j1_workspaces order by workspace");
    assert.deepEqual(visible.map((row) => row.workspace), hostedWorkspaces);
    await assert.rejects(reader.query("select event_id from public.subscription_event limit 1"), { code: "42501" });
    stage = "Grafana provisioning";
    evidence.grafana = await configureGrafana(api, target, password, existing);
    evidence.checks.push({ check: "Reader TLS, directly visible workspace scope, raw event denial and Grafana health", result: "PASS" });
    stage = "hosted authorization and trace comparison";
    await verifyAccess(reader, admin, workspaces, evidence);
    const anonymous = await fetch(`http://127.0.0.1:3003/api/dashboards/uid/${dashboardUid}`, { signal: AbortSignal.timeout(5000) });
    assert.equal(anonymous.status, 401, "Anonymous hosted Grafana dashboard access must be rejected.");
    evidence.access.push({ check: "Anonymous hosted Grafana dashboard API", result: "PASS", http_status: 401 });
    await compareGrafana(api, admin, { datasourceUid, dashboardUid, evidence, expectedRequests: fixtures, workspaces });
    evidence.result = "PASS";
  } catch (error) {
    evidence.failure = { stage, ...(String(error.code ?? "").match(/^[0-9A-Z]{5}$/) && { sqlstate: error.code }),
      ...(error.name === "AssertionError" && { check: error.message.split("\n")[0] }) };
    if (activated) {
      await reader?.end().catch(() => {});
      reader = null;
      try {
        await admin.query(await readFile(new URL("j1-hosted-revoke.sql", paths), "utf8"));
        evidence.failure.readerDisabled = true;
      } catch {
        evidence.failure.checkHostedRevocation = true;
      }
    }
    process.exitCode = 1;
  } finally {
    await reader?.end().catch(() => {});
    await admin?.end().catch(() => {});
    console.log(JSON.stringify(evidence, null, 2));
  }
}

const passwordPath = process.argv[2];
assert.ok(passwordPath?.startsWith("/private/tmp/approveflow-grafana-hosted.") &&
  passwordPath.endsWith("/operator-password"), "Supply the one-use operator input file from the private Terminal launcher.");
await setup(passwordPath);
