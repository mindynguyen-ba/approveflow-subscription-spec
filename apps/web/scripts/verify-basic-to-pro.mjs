import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { Pool } from "pg";
import { hostedVerification } from "./hosted-billing-verification.mjs";
import {
  accessToken,
  adminPool,
  localSupabase,
  localUrl,
  seedWorkspace,
} from "./local-billing-fixtures.mjs";

const [mode, extra] = process.argv.slice(2);
assert.ok((mode === undefined || mode === "--hosted") && extra === undefined, "Use --hosted or omit the mode for local verification.");
const hosted = mode === "--hosted" ? await hostedVerification() : null;
if (!hosted) process.loadEnvFile(new URL("../.env.local", import.meta.url));
const target = hosted ?? await localSupabase();
const pool = hosted?.pool ?? adminPool(target);
const app = hosted?.app ?? localUrl(process.env.APPROVEFLOW_APP_ORIGIN).origin;
const run = randomUUID().slice(0, 8);
const evidence = {
  run,
  executed_at: new Date().toISOString(),
  ...(hosted && { environment: "hosted-database", customer_app: "loopback" }),
  http: [],
  runs: [],
  sql: [],
};

async function http(
  label,
  route,
  { token, data, raw, headers = {}, expected = 200 } = {},
) {
  const isPost = data !== undefined || raw !== undefined;
  const response = await fetch(app + "/api" + route, {
    method: isPost ? "POST" : "GET",
    headers: {
      ...(token && { authorization: `Bearer ${token}` }),
      ...(isPost && { "content-type": "application/json" }),
      ...headers,
    },
    body: raw ?? (data !== undefined ? JSON.stringify(data) : undefined),
    signal: AbortSignal.timeout(15_000),
  });
  const body = await response.json();
  const correlation = response.headers.get("x-correlation-id");
  const requestId = response.headers.get("x-request-id");
  const observed = Object.fromEntries(
    ["current_plan_id", "status", "result", "can_manage_billing", "can_upgrade"].flatMap((key) =>
      ["string", "boolean"].includes(typeof body[key]) ? [[key, body[key]]] : [],
    ),
  );
  assert.match(requestId ?? "", /^[0-9a-f-]{36}$/, label + " request ID");
  evidence.http.push({
    check: label,
    status: response.status,
    request_id: requestId,
    ...(correlation && { correlation_id: correlation }),
    ...(body.error_code && { error: body.error_code }),
    ...(Object.keys(observed).length > 0 && { response: observed }),
  });
  assert.ok(
    [expected].flat().includes(response.status),
    `${label} expected HTTP ${expected}, received ${response.status} ${body.error_code ?? ""}`,
  );
  return { body, correlation, status: response.status, cookie: response.headers.get("set-cookie") };
}

const previewRoute = (sub) =>
  `/subscriptions/${sub.subscription_id}/change-previews`;
const confirmRoute = (sub) =>
  `/subscriptions/${sub.subscription_id}/change-requests`;
const contextRoute = (sub) => `/workspaces/${sub.slug}/subscription-context`;
const statusRoute = (request) => `/change-requests/${request}`;
const hmac = (key, value) =>
  createHmac("sha256", key).update(value).digest("hex");

function providerResult(
  attempt,
  result,
  amount,
  transaction = `uat:${attempt}`,
) {
  return {
    event_id: `uat:${attempt}`,
    provider_transaction_id: transaction,
    payment_attempt_id: attempt,
    invoice_id: null,
    result,
    amount,
    currency: "VND",
    occurred_at: new Date().toISOString(),
  };
}

function webhook(
  label,
  body,
  expected,
  { tamper = false, stale = false } = {},
) {
  const raw = JSON.stringify(body);
  const timestamp = String(Math.floor(Date.now() / 1000) - (stale ? 360 : 0));
  const proof = tamper
    ? "0".repeat(64)
    : hmac(hosted?.callbackSecret ?? process.env.DEMO_CALLBACK_SECRET, timestamp + "." + raw);
  return http(label, "/webhooks/payment-results", {
    raw,
    expected,
    headers: {
      "x-payment-timestamp": timestamp,
      "x-payment-signature": proof,
    },
  });
}

async function verifyCallbackReplay(label, payload, original) {
  const replay = await webhook(label, payload, 200);
  assert.deepEqual(replay.body, { ...original.body, result: "DUPLICATE_CALLBACK" });
  assert.equal(replay.correlation, original.correlation);
}

function expiredToken(token) {
  const draft = JSON.parse(
    Buffer.from(token.split(".")[0], "base64url").toString("utf8"),
  );
  draft.amounts.expires_at = new Date(Date.now() - 1000).toISOString();
  const payload = Buffer.from(JSON.stringify(draft)).toString("base64url");
  return `${payload}.${hmac(hosted?.quoteSecret ?? process.env.APPROVEFLOW_QUOTE_SECRET, payload)}`;
}
const attemptId = (status) => status.payment_session_url.split("/").at(-1);

async function deniedInsert(check, code, sql, parameters) {
  const db = await pool.connect();
  try {
    await db.query("begin");
    await assert.rejects(db.query(sql, parameters), { code });
    evidence.sql.push({ check, rejected_with: code });
  } finally {
    try {
      await db.query("rollback");
    } finally {
      db.release();
    }
  }
}

async function runEvidence(check, sub, result, expectedTypes) {
  const request = result.body.change_request_id;
  const { rows: attempts } = await pool.query(
    `
    select payment_attempt_id,status,amount,currency,provider_transaction_id
    from public.payment_attempt where change_request_id = $1 order by created_at
  `,
    [request],
  );
  const { rows: activations } = await pool.query(
    `
    select activation_id,status,failure_reason_code,started_at,completed_at from public.entitlement_activation
    where change_request_id = $1 order by completed_at
  `,
    [request],
  );
  const { rows: events } = await pool.query(
    `
    select event_id,event_type,previous_state,new_state,occurred_at
    from public.subscription_event where correlation_id = $1 order by event_id
  `,
    [result.correlation],
  );
  assert.deepEqual(
    events.map((event) => event.event_type),
    expectedTypes,
  );
  const { rows: outcomes } = await pool.query(
    `select payment_attempt_id, scr_status, recorded_at
     from public.payment_callback_outcome where payment_attempt_id = any($1::uuid[])
     order by recorded_at`,
    [attempts.map(({ payment_attempt_id }) => payment_attempt_id)],
  );
  evidence.runs.push({
    scenario: check,
    workspace_id: sub.workspace_id,
    subscription_id: sub.subscription_id,
    change_request_id: request,
    correlation_id: result.correlation,
    payment_attempts: attempts,
    activations,
    callback_outcomes: outcomes,
    events,
  });
  return { attempts, activations, outcomes };
}

async function subscriptionSnapshot(subscriptions) {
  const { rows } = await pool.query(`
    select w.slug, s.current_plan_id, s.status,
      (select count(*)::int from public.subscription_change_request r where r.subscription_id = s.subscription_id) as changes,
      (select count(*)::int from public.payment_attempt p join public.subscription_change_request r using (change_request_id)
        where r.subscription_id = s.subscription_id) as payment_attempts
    from public.subscription s join public.workspace w using (workspace_id)
    where s.subscription_id = any($1::uuid[]) order by w.slug
  `, [subscriptions.map(({ subscription_id }) => subscription_id)]);
  assert.equal(rows.length, subscriptions.length);
  return rows;
}

async function hostedSession(account, workspace) {
  const { cookie } = await http("Customer App password sign-in", "/billing/session", {
    data: account, headers: { origin: app },
  });
  assert.ok(cookie?.startsWith("approveflow_access=") &&
    /(?:^|;\s*)HttpOnly(?:;|$)/i.test(cookie) && /(?:^|;\s*)SameSite=Strict(?:;|$)/i.test(cookie) &&
    /(?:^|;\s*)Max-Age=[1-9]\d*(?:;|$)/i.test(cookie), "Expected a scoped browser session cookie.");
  const headers = { cookie: cookie.split(";")[0], origin: app };
  const sessionContext = await http("Cookie loads Basic Studio Agency context", contextRoute(workspace), { headers });
  assert.equal(sessionContext.body.current_plan_id, "TIER_BASIC");
  const page = await fetch(`${app}/plans`, { headers, cache: "no-store", signal: AbortSignal.timeout(15_000) });
  assert.ok(page.ok && (await page.text()).includes("ApproveFlow"), "The Customer App Plans route must render.");
  evidence.session = { login_http: 200, http_only: true, same_site: "Strict", plans_page_http: page.status };
  return headers;
}

try {
  if (!hosted) {
    assert.equal(localUrl(process.env.SUPABASE_URL).origin, target.api,
      "Configured Auth and the sandbox status must identify the same gateway.");
    const appDb = localUrl(process.env.APPROVEFLOW_DATABASE_URL);
    assert.equal(appDb.host + appDb.pathname, target.database.host + target.database.pathname,
      "Configured runtime and verification must identify the same database.");
  }
  const accounts = hosted?.accounts ?? ["OWNER", "BROWSER"].map((fixture) => {
    const email = process.env[`APPROVEFLOW_LOCAL_${fixture}_EMAIL`];
    const password = process.env[`APPROVEFLOW_LOCAL_${fixture}_PASSWORD`];
    assert.ok(email?.endsWith("@example.com") && password,
      "Configure both existing synthetic local Auth fixtures.");
    return { email, password };
  });
  const activationSlug =
    hosted?.activationSlug ?? process.env.APPROVEFLOW_DEMO_FAIL_FIRST_ACTIVATION_WORKSPACE;
  assert.ok(
    activationSlug?.startsWith("uat-activation-"),
    "Configure an unused UAT activation failure workspace.",
  );
  const readiness = await pool.query(
    `select exists(select 1 from public.workspace where slug = 'studio-agency') fixture,
            exists(select 1 from public.workspace where slug = $1) activation_already_used,
            (select count(*)::int from public.plan) plans,
            to_regclass('public.activation_retry_key') is not null activation_retry_migrated,
            to_regclass('public.payment_callback_outcome') is not null callback_outcome_migrated`,
    [activationSlug],
  );
  assert.deepEqual(
    readiness.rows[0],
    { fixture: true, activation_already_used: false, plans: 3, activation_retry_migrated: true, callback_outcome_migrated: true },
    "Expected a migrated, seeded demo and an unused activation workspace.",
  );
  const [owner, reviewer] = await Promise.all(
    accounts.map((account) => accessToken(target, account)),
  );
  assert.notEqual(owner.id, reviewer.id, "Use two distinct synthetic accounts.");
  const { token: ownerToken } = owner;
  const { token: adminToken } = reviewer;
  const ownerRole = { id: owner.id, role: "OWNER" };
  const reviewRole = (role) => ({ id: reviewer.id, role });
  const happy = hosted && !hosted.freshHappyWorkspace ? (await pool.query(`
    select w.slug, w.workspace_id, s.subscription_id
    from public.workspace w join public.subscription s using (workspace_id)
    where w.slug = 'studio-agency' and s.current_plan_id = 'TIER_BASIC'
      and exists(select 1 from public.workspace_membership m where m.workspace_id = w.workspace_id and m.user_id = $1 and m.role = 'OWNER' and m.active)
      and exists(select 1 from public.workspace_membership m where m.workspace_id = w.workspace_id and m.user_id = $2 and m.role = 'BILLING_ADMIN' and m.active)
      and not exists(select 1 from public.subscription_change_request r where r.subscription_id = s.subscription_id)
  `, [owner.id, reviewer.id])).rows[0] : await seedWorkspace(pool, `uat-happy-${run}`, [
    ownerRole, reviewRole("BILLING_ADMIN"),
  ]);
  assert.ok(happy, "Expected a fresh Basic Studio Agency fixture for hosted Customer App verification.");
  const memberWorkspace = await seedWorkspace(pool, `uat-member-${run}`, [
    ownerRole, reviewRole("MEMBER"),
  ]);
  const guestWorkspace = await seedWorkspace(pool, `uat-guest-${run}`, [
    ownerRole, reviewRole("GUEST"),
  ]);
  const failure = await seedWorkspace(pool, `uat-payment-${run}`, [ownerRole]);
  const activation = await seedWorkspace(pool, activationSlug, [ownerRole]);
  const blocked = await seedWorkspace(pool, `uat-blocked-${run}`, [ownerRole]);
  const subscriptions = [happy, memberWorkspace, guestWorkspace, failure, activation, blocked];
  if (hosted) {
    const initial = await subscriptionSnapshot(subscriptions);
    assert.ok(initial.every(({ current_plan_id, status, changes, payment_attempts }) =>
      current_plan_id === "TIER_BASIC" && status === "ACTIVE" && changes === 0 && payment_attempts === 0));
    evidence.snapshots = { before: initial };
  }
  await pool.query(
    `
    insert into public.invoice (subscription_id,status,amount_due,currency,grace_expires_at)
    values ($1,'PAST_DUE',79000,'VND',now()+interval '720 hours')
  `,
    [blocked.subscription_id],
  );
  await pool.query(
    "update public.subscription set status = 'PAST_DUE' where subscription_id = $1",
    [blocked.subscription_id],
  );

  await http("No session", contextRoute(happy), { expected: 401 });
  const browserSession = hosted ? await hostedSession(accounts[0], happy) : null;
  if (browserSession) {
    const rejected = await http("Different Origin cannot issue a billing command", previewRoute(happy), {
      headers: { ...browserSession, origin: "https://example.com" }, data: { target_plan_id: "TIER_PRO" }, expected: 403,
    });
    assert.equal(rejected.body.error_code, "ORIGIN_FORBIDDEN");
  }
  const memberContext = await http("Agency member can see plan and usage", contextRoute(memberWorkspace), {
    token: adminToken,
  });
  assert.equal(memberContext.body.current_plan_id, "TIER_BASIC");
  assert.equal(memberContext.body.can_manage_billing, false);
  assert.equal(memberContext.body.can_upgrade, false);
  assert.equal(memberContext.body.open_change, null);
  for (const [label, workspace] of [
    ["Guest", guestWorkspace],
    ["Other workspace", failure],
  ]) {
    await http(label + " cannot read workspace billing", contextRoute(workspace), {
      token: adminToken,
      expected: 403,
    });
  }
  for (const [label, workspace] of [
    ["Agency member", memberWorkspace],
    ["Guest", guestWorkspace],
    ["Other workspace", failure],
  ]) {
    await http(label + " cannot request quote", previewRoute(workspace), {
      token: adminToken,
      data: { target_plan_id: "TIER_PRO" },
      expected: 403,
    });
  }
  const before = await http("Owner Basic context", contextRoute(happy), {
    token: ownerToken,
  });
  assert.equal(before.body.current_plan_id, "TIER_BASIC");
  assert.equal(before.body.entitlements.FEAT_WEBHOOKS, false);
  assert.deepEqual(before.body.usage, {
    projects: 18,
    guests: 8,
    storageGB: 21,
  });
  await http("Billing admin context", contextRoute(happy), {
    token: adminToken,
  });
  await http("Same tier blocked", previewRoute(happy), {
    token: ownerToken,
    data: { target_plan_id: "TIER_BASIC" },
    expected: 400,
  });
  await http("Overdue invoice blocks plan change", previewRoute(blocked), {
    token: ownerToken,
    data: { target_plan_id: "TIER_PRO" },
    expected: 409,
  });

  const started = Date.now();
  const quote = await http("Basic to Pro quote", previewRoute(happy), {
    token: ownerToken,
    data: { target_plan_id: "TIER_PRO" },
  });
  const { body: money } = quote;
  assert.equal(money.billable_members, 2);
  const guestQuote = await http("Guest excluded from sandbox quote", previewRoute(guestWorkspace), {
    token: ownerToken,
    data: { target_plan_id: "TIER_PRO" },
  });
  assert.equal(guestQuote.body.billable_members, 1);
  assert.equal(money.currency, "VND");
  assert.equal(
    money.final_payable_amount,
    money.prorated_charge -
      money.remaining_credit -
      money.discount_amount +
      money.vat_amount,
  );
  assert.ok(
    Date.parse(money.expires_at) >= started + 899_000 &&
      Date.parse(money.expires_at) <= Date.now() + 900_000,
  );
  assert.equal(
    (
      await pool.query(
        "select 1 from public.subscription_change_request where subscription_id = $1",
        [happy.subscription_id],
      )
    ).rowCount,
    0,
  );
  assert.equal(
    (
      await pool.query(
        `
    select 1 from public.payment_attempt a join public.subscription_change_request r using (change_request_id) where r.subscription_id = $1
  `,
        [happy.subscription_id],
      )
    ).rowCount,
    0,
  );
  evidence.quote = {
    correlation_id: quote.correlation,
    members: money.billable_members,
    credit: money.remaining_credit,
    proration: money.prorated_charge,
    vat: money.vat_amount,
    total: money.final_payable_amount,
    expires_at: money.expires_at,
  };
  const expired = await http(
    "Expired signed quote rejected",
    confirmRoute(happy),
    {
      token: ownerToken,
      data: {
        preview_id: expiredToken(money.preview_id),
        idempotency_key: randomUUID(),
      },
      expected: 409,
    },
  );
  assert.equal(expired.body.error_code, "SUB_PREVIEW_EXPIRED");
  await pool.query(
    "update public.workspace_membership set active = false where workspace_id = $1 and user_id = $2",
    [happy.workspace_id, reviewer.id],
  );
  const drift = await http(
    "Changed billable membership invalidates quote",
    confirmRoute(happy),
    {
      token: ownerToken,
      data: { preview_id: money.preview_id, idempotency_key: randomUUID() },
      expected: 409,
    },
  );
  assert.equal(drift.body.error_code, "SUB_PREVIEW_EXPIRED");
  await pool.query(
    "update public.workspace_membership set active = true where workspace_id = $1 and user_id = $2",
    [happy.workspace_id, reviewer.id],
  );
  const otherQuote = await http(
    "Billing admin requests own quote",
    previewRoute(happy),
    {
      token: adminToken,
      data: { target_plan_id: "TIER_PRO" },
    },
  );
  const conflictingQuote = await http(
    "Owner requests a second quote before confirming",
    previewRoute(happy),
    {
      token: ownerToken,
      data: { target_plan_id: "TIER_PRO" },
    },
  );
  await http("A different user cannot reuse a quote", confirmRoute(happy), {
    token: adminToken,
    data: { preview_id: money.preview_id, idempotency_key: randomUUID() },
    expected: 403,
  });

  const body = { preview_id: money.preview_id, idempotency_key: randomUUID() };
  const confirmations = await Promise.all(
    ["Concurrent confirm A", "Concurrent confirm B"].map((label) =>
      http(label, confirmRoute(happy), {
        token: ownerToken,
        data: body,
        expected: [200, 201],
      }),
    ),
  );
  assert.deepEqual(
    confirmations.map(({ status }) => status).sort(),
    [200, 201],
  );
  assert.equal(
    confirmations[0].body.change_request_id,
    confirmations[1].body.change_request_id,
  );
  assert.deepEqual(confirmations[0].body, confirmations[1].body);
  assert.ok(confirmations.every(({ correlation }) => correlation === quote.correlation));
  const confirmed = confirmations[0];
  assert.equal(confirmed.correlation, quote.correlation);
  const happyRequest = confirmed.body.change_request_id;
  const happyAttempt = attemptId(confirmed.body);
  assert.equal(confirmed.body.current_plan_id, "TIER_BASIC");
  await deniedInsert(
    "SQL-01 rejects a second current subscription",
    "23505",
    `insert into public.subscription
       (workspace_id,current_plan_id,status,billing_cycle_start_at,billing_cycle_end_at)
     select workspace_id,current_plan_id,status,billing_cycle_start_at,billing_cycle_end_at
     from public.subscription where subscription_id = $1`,
    [happy.subscription_id],
  );
  await deniedInsert(
    "SQL-02 rejects a second open change",
    "23505",
    `insert into public.subscription_change_request
       (subscription_id,source_plan_id,target_plan_id,change_type,status,requested_by,
        idempotency_key,quote_digest,quote,correlation_id)
     select subscription_id,source_plan_id,target_plan_id,change_type,status,requested_by,
            gen_random_uuid(),gen_random_uuid()::text,quote,gen_random_uuid()
     from public.subscription_change_request where change_request_id = $1`,
    [happyRequest],
  );
  await deniedInsert(
    "Payment attempt requires exactly one parent",
    "23514",
    `insert into public.payment_attempt (idempotency_key,status,amount,currency)
     values (gen_random_uuid(),'PENDING',0,'VND')`,
    [],
  );
  await http("Second open request blocked", confirmRoute(happy), {
    token: adminToken,
    data: {
      preview_id: otherQuote.body.preview_id,
      idempotency_key: randomUUID(),
    },
    expected: 409,
  });
  await http(
    "Billing admin can read shared upgrade status",
    statusRoute(happyRequest),
    { token: adminToken, expected: 200 },
  );
  const conflictingKey = await http("Changed payload cannot reuse the confirm key", confirmRoute(happy), {
    token: ownerToken,
    data: { ...body, preview_id: conflictingQuote.body.preview_id },
    expected: 409,
  });
  assert.equal(conflictingKey.body.error_code, "SUB_IDEMPOTENCY_CONFLICT");

  const callback = providerResult(
    happyAttempt,
    "SUCCESSFUL",
    money.final_payable_amount,
    `sandbox:${happyAttempt}`,
  );
  callback.event_id = `sandbox:${happyAttempt}`;
  await webhook("Invalid signature", callback, 401, { tamper: true });
  await webhook("Stale signature timestamp", callback, 401, { stale: true });
  await webhook(
    "Signed mismatched charge",
    { ...callback, amount: callback.amount + 1 },
    422,
  );
  await webhook(
    "Signed mismatched currency",
    { ...callback, currency: "USD" },
    422,
  );
  await webhook(
    "Signed unknown attempt",
    { ...callback, payment_attempt_id: randomUUID() },
    404,
  );
  assert.equal(
    (
      await http(
        "Invalid callbacks leave Basic active",
        statusRoute(happyRequest),
        { token: ownerToken },
      )
    ).body.status,
    "PAYMENT_PENDING",
  );
  await http(
    "Sandbox rejects an unsupported payment method",
    `/sandbox/payment-attempts/${happyAttempt}/complete`,
    {
      token: ownerToken,
      data: { result: "SUCCESSFUL", payment_method: "UNSUPPORTED" },
      expected: 400,
    },
  );
  const simulated = await http(
    "Authorized sandbox posts signed webhook",
    `/sandbox/payment-attempts/${happyAttempt}/complete`,
    {
      token: ownerToken,
      data: { result: "SUCCESSFUL", payment_method: "CARD" },
    },
  );
  assert.equal(simulated.body.payment_method, "CARD");
  const applied = await http(
    "Verified payment and activation apply Pro",
    statusRoute(happyRequest),
    { token: ownerToken },
  );
  assert.equal(applied.body.status, "APPLIED");
  assert.equal(applied.body.current_plan_id, "TIER_PRO");
  const replayConfirm = await http("Confirm replay after activation returns the original checkout", confirmRoute(happy), {
    token: ownerToken,
    data: body,
  });
  assert.deepEqual(replayConfirm.body, confirmed.body);
  evidence.duplicate_confirmation = {
    correlation_id: confirmed.correlation,
    concurrent_http_statuses: confirmations.map(({ status }) => status),
    replay_after_activation_status: replayConfirm.status,
    same_checkout_response: true,
  };
  const replay = await webhook("Duplicate webhook replay", callback, 200);
  assert.equal(replay.body.result, "DUPLICATE_CALLBACK");
  assert.equal(replay.correlation, quote.correlation);
  await webhook(
    "Replayed event with different outcome",
    { ...callback, result: "FAILED" },
    422,
  );
  const after = await http(
    "Pro entitlement effective in context",
    contextRoute(happy),
    { token: adminToken },
  );
  assert.equal(after.body.entitlements.FEAT_WEBHOOKS, true);
  assert.equal(after.body.entitlements.QUOTA_ACTIVE_PROJECTS, null);
  assert.equal(Object.keys(after.body.entitlements).length, 19);
  assert.deepEqual(after.body.usage, before.body.usage);
  if (browserSession) {
    const refresh = await fetch(`${app}/plans`, { headers: browserSession, cache: "no-store", signal: AbortSignal.timeout(15_000) });
    assert.ok(refresh.ok && (await refresh.text()).includes("ApproveFlow"));
    const reloaded = await http("Refresh reloads persisted Studio Agency Pro context", contextRoute(happy), { headers: browserSession });
    assert.equal(reloaded.body.current_plan_id, "TIER_PRO");
    const signOut = await http("Customer App sign-out clears browser session", "/billing/session/end", { headers: browserSession, data: {} });
    assert.ok(signOut.cookie?.startsWith("approveflow_access=;") && /(?:^|;\s*)Max-Age=0(?:;|$)/i.test(signOut.cookie));
    await http("Billing is unauthenticated after clearing the session", contextRoute(happy), { expected: 401 });
    evidence.session.refresh_page_http = refresh.status;
    evidence.session.refresh_plan = reloaded.body.current_plan_id;
    evidence.session.sign_out_cookie_cleared = true;
  }
  const happyEvidence = await runEvidence("upgrade_success", happy, applied, [
    "UPGRADE_QUOTE_CREATED",
    "UPGRADE_CONFIRMED",
    "PAYMENT_VERIFIED",
    "ENTITLEMENTS_APPLIED",
  ]);
  assert.equal(happyEvidence.attempts.length, 1);
  assert.equal(happyEvidence.activations.length, 1);
  assert.deepEqual(happyEvidence.outcomes.map(({ scr_status }) => scr_status), ["APPLIED"]);

  async function requestUpgrade(sub) {
    const quoted = await http(sub.slug + " quote", previewRoute(sub), {
      token: ownerToken,
      data: { target_plan_id: "TIER_PRO" },
    });
    const changed = await http(sub.slug + " confirm", confirmRoute(sub), {
      token: ownerToken,
      data: {
        preview_id: quoted.body.preview_id,
        idempotency_key: randomUUID(),
      },
      expected: 201,
    });
    assert.equal(changed.correlation, quoted.correlation);
    return { changed, amount: quoted.body.final_payable_amount };
  }

  const failedPayment = await requestUpgrade(failure);
  const failureRequest = failedPayment.changed.body.change_request_id;
  const failedAttempt = attemptId(failedPayment.changed.body);
  await http("Workspace isolation on upgrade status", statusRoute(failureRequest), {
    token: adminToken,
    expected: 403,
  });
  await http("Workspace isolation on checkout", `/sandbox/payment-attempts/${failedAttempt}`, {
    token: adminToken,
    expected: 403,
  });
  await webhook(
    "Provider transaction cannot be reused on another request",
    providerResult(
      failedAttempt,
      "SUCCESSFUL",
      failedPayment.amount,
      callback.provider_transaction_id,
    ),
    422,
  );
  const failedResult = providerResult(failedAttempt, "FAILED", failedPayment.amount);
  const originalFailed = await webhook("Signed payment failure accepted", failedResult, 200);
  assert.equal(originalFailed.body.status, "PAYMENT_FAILED");
  const failedStatus = await http(
    "Payment failure keeps Basic",
    statusRoute(failureRequest),
    { token: ownerToken },
  );
  assert.equal(failedStatus.body.status, "PAYMENT_FAILED");
  assert.equal(failedStatus.body.current_plan_id, "TIER_BASIC");
  const retryBody = { idempotency_key: randomUUID() };
  const retried = await http(
    "Retry payment on original request",
    statusRoute(failureRequest) + "/payment-attempts",
    {
      token: ownerToken,
      data: retryBody,
      expected: 201,
    },
  );
  assert.equal(retried.body.change_request_id, failureRequest);
  assert.equal(retried.correlation, failedPayment.changed.correlation);
  const newAttempt = attemptId(retried.body);
  assert.notEqual(newAttempt, failedAttempt);
  const existingRetry = await http(
    "Retry command is idempotent",
    statusRoute(failureRequest) + "/payment-attempts",
    { token: ownerToken, data: retryBody },
  );
  assert.equal(attemptId(existingRetry.body), newAttempt);
  await webhook(
    "Verified retry applies Pro",
    providerResult(newAttempt, "SUCCESSFUL", failedPayment.amount),
    200,
  );
  const recovered = await http(
    "Plan after successful retry",
    statusRoute(failureRequest),
    { token: ownerToken },
  );
  assert.equal(recovered.body.current_plan_id, "TIER_PRO");
  await verifyCallbackReplay("Replay preserves original payment failure after recovery", failedResult, originalFailed);
  const failureEvidence = await runEvidence(
    "payment_failure_and_retry",
    failure,
    recovered,
    [
      "UPGRADE_QUOTE_CREATED",
      "UPGRADE_CONFIRMED",
      "PAYMENT_FAILED",
      "PAYMENT_RETRIED",
      "PAYMENT_VERIFIED",
      "ENTITLEMENTS_APPLIED",
    ],
  );
  assert.deepEqual(
    failureEvidence.attempts.map(({ status }) => status),
    ["FAILED", "SUCCESSFUL"],
  );
  assert.equal(failureEvidence.activations.length, 1);
  assert.deepEqual(failureEvidence.outcomes.map(({ scr_status }) => scr_status), ["PAYMENT_FAILED", "APPLIED"]);

  const failedActivation = await requestUpgrade(activation);
  const activationRequest = failedActivation.changed.body.change_request_id;
  const paidAttempt = attemptId(failedActivation.changed.body);
  const paidResult = providerResult(paidAttempt, "SUCCESSFUL", failedActivation.amount);
  const callbacks = await Promise.all(
    ["Concurrent payment callback A", "Concurrent payment callback B"].map(
      (label) => webhook(label, paidResult, 200),
    ),
  );
  assert.deepEqual(callbacks.map(({ body }) => body.result).sort(), [
    "ACCEPTED", "DUPLICATE_CALLBACK",
  ]);
  for (const { body, correlation } of callbacks) {
    assert.equal(correlation, failedActivation.changed.correlation);
    assert.equal(body.change_request_id, activationRequest);
    assert.equal(body.status, "ACTIVATION_FAILED");
  }
  evidence.concurrent_callbacks = {
    correlation_id: failedActivation.changed.correlation,
    outcomes: callbacks.map(({ body }) => ({ result: body.result, status: body.status })),
  };
  const activationStatus = await http(
    "Paid activation failure keeps Basic",
    statusRoute(activationRequest),
    { token: ownerToken },
  );
  assert.equal(activationStatus.body.status, "ACTIVATION_FAILED");
  assert.equal(activationStatus.body.current_plan_id, "TIER_BASIC");
  const { rows: beforeActivationRetry } = await pool.query(
    `select payment_attempt_id, status, amount, currency, provider_transaction_id
     from public.payment_attempt where change_request_id = $1`,
    [activationRequest],
  );
  assert.deepEqual(
    beforeActivationRetry.map(({ payment_attempt_id, status }) => ({ payment_attempt_id, status })),
    [{ payment_attempt_id: paidAttempt, status: "SUCCESSFUL" }],
  );
  await http(
    "Paid upgrade cannot retry payment",
    statusRoute(activationRequest) + "/payment-attempts",
    {
      token: ownerToken,
      data: { idempotency_key: randomUUID() },
      expected: 409,
    },
  );
  const activationRetry = { idempotency_key: randomUUID() };
  const repaired = await http(
    "Activation is retried without checkout",
    statusRoute(activationRequest) + "/activation-attempts",
    { token: ownerToken, data: activationRetry },
  );
  assert.equal(repaired.body.status, "APPLIED");
  assert.equal(repaired.body.current_plan_id, "TIER_PRO");
  assert.equal(repaired.body.payment_session_url, null);
  const replayActivation = await http(
    "Repeated activation returns applied result",
    statusRoute(activationRequest) + "/activation-attempts",
    { token: ownerToken, data: activationRetry },
  );
  assert.deepEqual(replayActivation.body, repaired.body);
  const originalPaid = callbacks.find(({ body }) => body.result === "ACCEPTED");
  await verifyCallbackReplay("Replay preserves original activation failure after recovery", paidResult, originalPaid);
  await verifyCallbackReplay("Replay with a different event ID preserves the original outcome", {
    ...paidResult,
    event_id: `${paidResult.event_id}:alias`,
  }, originalPaid);
  const activationEvidence = await runEvidence(
    "activation_failure_and_retry",
    activation,
    repaired,
    [
      "UPGRADE_QUOTE_CREATED",
      "UPGRADE_CONFIRMED",
      "PAYMENT_VERIFIED",
      "ACTIVATION_FAILED",
      "ENTITLEMENTS_APPLIED",
    ],
  );
  assert.deepEqual(
    activationEvidence.activations.map(({ status }) => status),
    ["FAILED", "APPLIED"],
  );
  assert.deepEqual(activationEvidence.attempts, beforeActivationRetry);
  assert.deepEqual(activationEvidence.outcomes.map(({ scr_status }) => scr_status), ["ACTIVATION_FAILED"]);
  await deniedInsert("Original callback outcome is unique per payment attempt", "23505",
    `insert into public.payment_callback_outcome (payment_attempt_id, scr_status)
     values ($1, 'APPLIED')`, [paidAttempt]);
  const keyedActivation = await pool.query(
    `select status from public.entitlement_activation
     where change_request_id = $1 and idempotency_key = $2`,
    [activationRequest, activationRetry.idempotency_key],
  );
  assert.deepEqual(keyedActivation.rows, [{ status: "APPLIED" }]);
  await deniedInsert(
    "Activation retry key is unique within the request",
    "23505",
    `insert into public.entitlement_activation
       (change_request_id, status, failure_reason_code, idempotency_key)
     values ($1, 'FAILED', 'VERIFIER_DUPLICATE', $2)`,
    [activationRequest, activationRetry.idempotency_key],
  );
  evidence.activation_retry = {
    correlation_id: repaired.correlation,
    before: { plan: activationStatus.body.current_plan_id, attempts: beforeActivationRetry.length },
    after: { plan: repaired.body.current_plan_id, attempts: activationEvidence.attempts.length },
    payment_attempt_id: paidAttempt,
    same_payment_record: true,
    same_retry_response: true,
  };

  if (!hosted || hosted.testInterruptedActivation) {
    // Block only activation prerequisites. The verified-payment transaction can still commit.
    const interrupted = await seedWorkspace(pool, `uat-interrupted-${run}`, [ownerRole]);
    const { changed, amount } = await requestUpgrade(interrupted);
    const request = changed.body.change_request_id;
    const payment = attemptId(changed.body);
    const payload = providerResult(payment, "SUCCESSFUL", amount);
    async function pendingSnapshot() {
      const { rows } = await pool.query(
        `select r.status as scr_status, s.current_plan_id, p.status as payment_status,
                a.activation_id, a.status as activation_status, a.started_at, a.completed_at,
                o.scr_status as callback_status
         from public.subscription_change_request r
         join public.subscription s using (subscription_id)
         join public.payment_attempt p using (change_request_id)
         join public.entitlement_activation a using (change_request_id)
         left join public.payment_callback_outcome o using (payment_attempt_id)
         where r.change_request_id = $1`,
        [request],
      );
      return rows;
    }

    const blocker = await pool.connect();
    let pending;
    let original;
    try {
      await blocker.query("begin");
      await blocker.query("set local lock_timeout = '2s'");
      await blocker.query("lock table public.plan_entitlement in access exclusive mode");
      const inFlight = webhook("Verified payment survives activation lock timeout", payload, 500);
      // Attach a handler before probing SQL so a request failure cannot hide the SQL result.
      void inFlight.catch(() => {});
      for (let probe = 0; probe < 30; probe++) {
        pending = await pendingSnapshot();
        if (pending.length) break;
        await delay(100);
      }
      original = await inFlight;
    } finally {
      try {
        await blocker.query("rollback");
      } finally {
        blocker.release();
      }
    }
    assert.equal(pending.length, 1);
    const [snapshot] = pending;
    assert.deepEqual(snapshot, {
      scr_status: "ACTIVATION_PENDING", current_plan_id: "TIER_BASIC", payment_status: "SUCCESSFUL",
      activation_id: snapshot.activation_id, activation_status: "PENDING",
      started_at: snapshot.started_at, completed_at: null, callback_status: null,
    });
    assert.ok(snapshot.started_at instanceof Date);
    await deniedInsert("One PENDING activation per SCR", "23505",
      `insert into public.entitlement_activation (change_request_id, status, completed_at)
       values ($1, 'PENDING', null)`, [request]);
    await deniedInsert("PENDING requires a start time", "23514",
      `insert into public.entitlement_activation (change_request_id, status, started_at, completed_at)
       values ($1, 'PENDING', null, null)`, [request]);
    const unresolved = await webhook("Unfinished duplicate does not process activation", payload, 500);
    assert.equal(unresolved.body.error_code, "PAYMENT_CALLBACK_PROCESSING_FAILED");
    assert.deepEqual(await pendingSnapshot(), pending);
    const retry = { idempotency_key: randomUUID() };
    await http("Foreign tenant cannot resume interrupted activation", `${statusRoute(request)}/activation-attempts`, {
      token: adminToken, data: retry, expected: 403,
    });
    const resumed = await http("Authorized retry resumes the same PENDING activation", `${statusRoute(request)}/activation-attempts`, {
      token: ownerToken, data: retry,
    });
    assert.equal(resumed.body.status, "APPLIED");
    assert.equal(resumed.body.current_plan_id, "TIER_PRO");
    const replay = await webhook("Replay after interruption and recovery returns the durable outcome", payload, 200);
    assert.deepEqual(replay.body, { result: "DUPLICATE_CALLBACK", status: "APPLIED", change_request_id: request });
    assert.equal(replay.correlation, changed.correlation);
    const recovery = await runEvidence("interrupted_activation_recovery", interrupted, resumed, [
      "UPGRADE_QUOTE_CREATED", "UPGRADE_CONFIRMED", "PAYMENT_VERIFIED", "ENTITLEMENTS_APPLIED",
    ]);
    assert.equal(recovery.attempts.length, 1);
    assert.equal(recovery.attempts[0].payment_attempt_id, payment);
    assert.equal(recovery.activations.length, 1);
    assert.equal(recovery.activations[0].activation_id, snapshot.activation_id);
    assert.equal(recovery.activations[0].status, "APPLIED");
    assert.ok(recovery.activations[0].completed_at >= snapshot.started_at);
    assert.deepEqual(recovery.outcomes.map(({ scr_status }) => scr_status), ["APPLIED"]);
    evidence.pending_activation_recovery = {
      correlation_id: changed.correlation, before: snapshot,
      interrupted_http: original.status, unresolved_duplicate_http: unresolved.status,
      after: (await pendingSnapshot())[0], same_payment_and_activation: true,
    };
  }

  const source = await readFile(
    new URL(
      "../../../docs/05-data-and-integration/sql-invariants.md",
      import.meta.url,
    ),
    "utf8",
  );
  const checks = source
    .match(/```sql\n([\s\S]*?)```/)[1]
    .split(";")
    .slice(0, 5);
  for (const sql of checks) {
    const id = sql.match(/SQL-\d\d/)[0];
    const result = await pool.query(sql);
    assert.equal(result.rowCount, 0, id);
    evidence.sql.push({ check: id, invalid_rows: result.rowCount });
  }

  const privilege = (
    await pool.query(`
    select has_table_privilege('anon','public.subscription_event','select') anon_reads,
           has_table_privilege('authenticated','public.subscription_event','select') authenticated_reads,
           has_table_privilege('approveflow_runtime','public.subscription_event','update') runtime_rewrites
  `)
  ).rows[0];
  assert.deepEqual(privilege, {
    anon_reads: false,
    authenticated_reads: false,
    runtime_rewrites: false,
  });
  evidence.sql.push({
    check: "Event read and rewrite privileges",
    ...privilege,
  });
  const { rows: [permissions] } = await pool.query(`
    select (select bool_and(relrowsecurity) from pg_class
            where oid in ('public.payment_callback_outcome'::regclass, 'public.entitlement_activation'::regclass)) rls,
           (select bool_and(not has_table_privilege(role, 'public.payment_callback_outcome', 'SELECT')
                        and not has_table_privilege(role, 'public.payment_callback_outcome', 'INSERT')
                        and not has_column_privilege(role, 'public.entitlement_activation', 'status', 'UPDATE'))
            from unnest(array['anon','authenticated']) role) public_denied,
           has_table_privilege('approveflow_runtime','public.payment_callback_outcome','SELECT') runtime_reads,
           has_table_privilege('approveflow_runtime','public.payment_callback_outcome','INSERT') runtime_inserts,
           has_table_privilege('approveflow_runtime','public.payment_callback_outcome','UPDATE, DELETE') runtime_rewrites,
           has_column_privilege('approveflow_runtime','public.entitlement_activation','status','UPDATE') runtime_finalizes,
           has_column_privilege('approveflow_runtime','public.entitlement_activation','started_at','UPDATE') runtime_rewrites_start
  `);
  assert.deepEqual(permissions, { rls: true, public_denied: true, runtime_reads: true,
    runtime_inserts: true, runtime_rewrites: false, runtime_finalizes: true, runtime_rewrites_start: false });
  evidence.sql.push({ check: "Callback and activation RLS and runtime grants", ...permissions });
  {
    const connectionString = hosted?.runtimeDatabase ?? localUrl(process.env.APPROVEFLOW_DATABASE_URL).href;
    const runtime = new Pool({ connectionString, connectionTimeoutMillis: 5000 });
    try {
      const db = await runtime.connect();
      try {
        await db.query("begin");
        await db.query("set local role approveflow_runtime");
        const rewrite = await db.query(`update public.entitlement_activation set completed_at = now()
          where activation_id = $1`, [activationEvidence.activations[0].activation_id]);
        assert.equal(rewrite.rowCount, 0);
        evidence.sql.push({ check: "RLS denies runtime rewriting a terminal activation", terminal_rows_rewritten: 0 });
      } finally {
        await db.query("rollback").finally(() => db.release());
      }
    } finally {
      await runtime.end();
    }
  }
  if (hosted) {
    const snapshots = await subscriptionSnapshot(subscriptions);
    for (const [workspace, plan, changes, paymentAttempts] of [
      [happy, "TIER_PRO", 1, 1], [failure, "TIER_PRO", 1, 2], [activation, "TIER_PRO", 1, 1],
      [memberWorkspace, "TIER_BASIC", 0, 0], [guestWorkspace, "TIER_BASIC", 0, 0], [blocked, "TIER_BASIC", 0, 0],
    ]) {
      const row = snapshots.find(({ slug }) => slug === workspace.slug);
      assert.equal(row.current_plan_id, plan);
      assert.equal(row.changes, changes);
      assert.equal(row.payment_attempts, paymentAttempts);
    }
    evidence.snapshots.after = snapshots;
  }
  console.log(JSON.stringify(evidence, null, 2));
} finally {
  await pool.end();
}
