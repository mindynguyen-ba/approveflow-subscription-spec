import assert from "node:assert/strict";
import { dashboard } from "./dashboard.mjs";

const traces = [
  { uat: "UAT-02", events: ["UPGRADE_QUOTE_CREATED", "UPGRADE_CONFIRMED", "PAYMENT_VERIFIED", "ENTITLEMENTS_APPLIED"],
    payments: ["SUCCESSFUL"], activations: ["APPLIED"] },
  { uat: "UAT-03", events: ["UPGRADE_QUOTE_CREATED", "UPGRADE_CONFIRMED", "PAYMENT_FAILED", "PAYMENT_RETRIED",
    "PAYMENT_VERIFIED", "ENTITLEMENTS_APPLIED"], payments: ["FAILED", "SUCCESSFUL"], activations: ["APPLIED"] },
  { uat: "UAT-04", events: ["UPGRADE_QUOTE_CREATED", "UPGRADE_CONFIRMED", "PAYMENT_VERIFIED", "ACTIVATION_FAILED",
    "ENTITLEMENTS_APPLIED"], payments: ["SUCCESSFUL"], activations: ["FAILED", "APPLIED"] },
];
const ict = (column) => `to_char(${column} at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY HH24:MI:SS')`;

function literal(value) {
  return "'" + value.replaceAll("'", "''") + "'";
}

export async function verifyAccess(reader, admin, workspaces, evidence) {
  const scopes = Object.values(workspaces).sort();
  const { rows } = await reader.query("select workspace from approveflow_observability.j1_workspaces order by workspace");
  assert.deepEqual(rows.map((row) => row.workspace), scopes);
  evidence.access.push({ check: "Reader workspace enumeration", result: "PASS", workspaces: rows.length });
  const { rows: [{ write_grants: writeGrants }] } = await reader.query(`
    select count(*)::int as write_grants
    from (values ('j1_workspaces'), ('j1_timeline'), ('j1_requests'), ('j1_payments'), ('j1_activations')) views(name)
    cross join (values ('INSERT'), ('UPDATE'), ('DELETE'), ('TRUNCATE')) privileges(privilege)
    where has_table_privilege(current_user, 'approveflow_observability.' || name, privilege)
  `);
  assert.equal(writeGrants, 0);
  evidence.access.push({ check: "No write privileges on observation views", result: "PASS", count: writeGrants });

  const { rows: [foreign] } = await admin.query(`
    select w.slug, r.correlation_id
    from public.subscription_change_request r
    join public.subscription s using (subscription_id)
    join public.workspace w using (workspace_id)
    where not (w.slug = any($1::text[]))
      and exists (select 1 from public.payment_attempt p where p.change_request_id = r.change_request_id)
      and exists (select 1 from public.entitlement_activation a where a.change_request_id = r.change_request_id)
    order by r.created_at desc limit 1`, [scopes]);
  assert.ok(foreign, "Cross-workspace check needs an existing out-of-scope run.");
  for (const projection of ["j1_timeline", "j1_requests", "j1_payments", "j1_activations"]) {
    const { rows } = await reader.query(`
      select count(*)::int as count from approveflow_observability.${projection}
      where workspace = $1 or correlation_id = $2`, [foreign.slug, foreign.correlation_id]);
    assert.equal(rows[0].count, 0);
    evidence.access.push({ check: `Cross-workspace isolation in ${projection}`, result: "PASS" });
  }

  const denied = [
    ["Read raw event table", "select event_id from public.subscription_event limit 1"],
    ["Read workspace allowlist table", "select workspace_id from approveflow_observability.workspace_scope limit 1"],
    ["Read raw callback receipts", "select received_at from public.payment_webhook_receipt limit 1"],
    ["Write to workspace allowlist", "delete from approveflow_observability.workspace_scope where false"],
    ["Insert into event table", "insert into public.subscription_event (event_type) select 'test' where false"],
    ["Update SCR", "update public.subscription_change_request set status = 'APPLIED' where false"],
    ["Update payment attempt", "update public.payment_attempt set status = 'FAILED' where false"],
    ["Update activation", "update public.entitlement_activation set status = 'FAILED' where false"],
    ["Write through an observation view", "delete from approveflow_observability.j1_timeline where false", "55000"],
    ["Assume billing runtime role", "set local role approveflow_runtime"],
    ["Assume view owner role", "set local role approveflow_j1_view_owner"],
    ["Create object in observability schema", "create table approveflow_observability.reader_probe (id int)"],
  ];
  for (const [check, query, sqlstate = "42501"] of denied) {
    try {
      // Verify actual privileges even if a reader overrides its default transaction mode.
      await reader.query("begin read write");
      await assert.rejects(reader.query(query), { code: sqlstate }, check);
      evidence.access.push({ check, result: "PASS", sqlstate });
    } finally {
      await reader.query("rollback");
    }
  }
}

async function readSource(admin, workspace, expectedRequest) {
  const { rows: requests } = await admin.query(`
    select w.slug, r.correlation_id, r.change_request_id, r.status, r.source_plan_id, r.target_plan_id,
           s.current_plan_id, ${ict("r.completed_at")} as completed
    from public.workspace w join public.subscription s using (workspace_id)
    join public.subscription_change_request r using (subscription_id)
    where w.slug = $1 and r.change_type = 'UPGRADE' and ($2::uuid is null or r.change_request_id = $2)`,
    [workspace, expectedRequest?.scr ?? null]);
  assert.equal(requests.length, 1, "Expected one SCR for the selected UAT trace.");
  const [r] = requests;
  if (expectedRequest) assert.equal(r.correlation_id, expectedRequest.correlation, "Original UAT correlation ID");
  const events = await admin.query(`select event_id::text, ${ict("occurred_at")} as occurred, event_type, previous_state, new_state,
                       correlation_id, change_request_id
      from public.subscription_event e where correlation_id = $1 order by e.event_id`, [r.correlation_id]);
  const payments = await admin.query(`select payment_attempt_id, status, amount::float8, currency,
                       ${ict("created_at")} as created, ${ict("confirmed_at")} as confirmed
      from public.payment_attempt where change_request_id = $1 order by created_at, payment_attempt_id`, [r.change_request_id]);
  const activations = await admin.query(`select activation_id, status, failure_reason_code,
                       ${ict("started_at")} as started, ${ict("completed_at")} as completed
      from public.entitlement_activation where change_request_id = $1
      order by coalesce(started_at, completed_at), activation_id`, [r.change_request_id]);
  return [r, events.rows, payments.rows, activations.rows];
}

export async function compareGrafana(api, admin, { datasourceUid, dashboardUid, workspaces, evidence, expectedRequests }) {
  const health = await api(`/api/datasources/uid/${datasourceUid}/health`);
  assert.equal(health.status, 200, "Grafana PostgreSQL data source health");
  assert.equal(health.body.status, "OK");
  const provisioned = await api(`/api/dashboards/uid/${dashboardUid}`);
  assert.equal(provisioned.status, 200);
  const { dashboard: actualDashboard } = provisioned.body;
  assert.equal(actualDashboard.refresh, "5s");
  const investigation = dashboard.panels.map(({ id }) => actualDashboard.panels.find((panel) => panel.id === id));
  assert.deepEqual(investigation.map((panel) => panel?.targets[0].rawSql),
    dashboard.panels.map((panel) => panel.targets[0].rawSql));

  const variable = actualDashboard.templating.list.find((item) => item.name === "workspace");
  assert.equal(variable.datasource.uid, datasourceUid);
  const variableResponse = await api("/api/ds/query", "POST", {
    from: String(Date.now() - 60_000), to: String(Date.now()),
    queries: [{ refId: "workspaces", datasource: { type: "postgres", uid: datasourceUid },
      rawSql: variable.query, format: "table", rawQuery: true, editorMode: "code" }],
  });
  assert.equal(variableResponse.status, 200);
  const variableResult = variableResponse.body.results.workspaces;
  assert.equal(variableResult.status, 200);
  assert.deepEqual(variableResult.frames[0].data.values[0], Object.values(workspaces).sort());
  evidence.access.push({ check: "Grafana dropdown contains exactly five approved workspaces", result: "PASS" });

  for (const trace of traces) {
    const [request, events, payments, activations] = await readSource(admin, workspaces[trace.uat], expectedRequests?.[trace.uat]);
    assert.deepEqual(events.map((event) => event.event_type), trace.events);
    assert.deepEqual(payments.map((attempt) => attempt.status), trace.payments);
    assert.deepEqual(activations.map((attempt) => attempt.status), trace.activations);
    assert.equal(request.status, "APPLIED");
    assert.equal(request.current_plan_id, "TIER_PRO");
    const queries = investigation.map((panel, index) => ({
      ...panel.targets[0], refId: String(index + 1),
      datasource: { type: "postgres", uid: datasourceUid },
      rawSql: panel.targets[0].rawSql
        .replaceAll("${workspace:sqlstring}", literal(request.slug))
        .replaceAll("${correlation:sqlstring}", literal(request.correlation_id)),
    }));
    const response = await api("/api/ds/query", "POST", {
      from: String(new Date("2020-01-01T00:00:00Z").valueOf()), to: String(Date.now() + 60_000), queries,
    });
    const { results } = response.body;
    assert.equal(response.status, 200, `Grafana data source query for ${trace.uat}`);
    const expected = [[[request.slug, request.correlation_id, request.change_request_id, request.status,
      request.source_plan_id, request.target_plan_id, request.current_plan_id, request.completed]],
      events.map(Object.values), payments.map(Object.values), activations.map(Object.values)];
    for (let i = 0; i < expected.length; i++) {
      const result = results[String(i + 1)];
      assert.equal(result.status, 200, `Grafana panel ${investigation[i].title}`);
      const { data: { values } } = result.frames[0];
      assert.deepEqual(expected[i].map((_, row) => values.map((col) => col[row])), expected[i],
        `Grafana panel ${investigation[i].title} matches PostgreSQL rows`);
      assert.equal(values[0].length, expected[i].length);
    }
    evidence.traces.push({ case: trace.uat, result: "PASS", request, events, payments, activations });
  }
}
