import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { parseEnv } from "node:util";
import { accessToken } from "../../apps/web/scripts/local-billing-fixtures.mjs";
import { connectHosted, dashboardUid, datasourceUid, fixtures, hostedTarget, privateRead, readerRole } from "./hosted-supabase.mjs";

const [runnerPath, accountsPath, sinceInput, screenshotPath] = process.argv.slice(2);
assert.ok(runnerPath?.startsWith("/private/tmp/") && accountsPath?.startsWith("/private/tmp/"),
  "Provide the verified isolated browser runner and private UAT accounts file.");
const since = new Date(sinceInput);
assert.ok(Number.isFinite(since.valueOf()) && since <= new Date(), "Provide the original verification start time in UTC.");
const origin = "http://127.0.0.1:3003";
const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const report = { result: "FAIL", workspace: fixtures.member.slug, refreshSeconds: 5 };
let app, browser, reader;
let stage = "hosted reader and fixture";

try {
  const target = await hostedTarget();
  const { startApp, launchChrome, projectRef } = await import(pathToFileURL(runnerPath).href);
  assert.equal(target.profile.SUPABASE_URL, `https://${projectRef}.supabase.co`);
  const readerPassword = await privateRead(new URL("./.local/hosted-reader", import.meta.url));
  reader = await connectHosted(target, readerRole, readerPassword);
  const assertFreshFixture = async () => {
    const { rows } = await reader.query(`select correlation_id from approveflow_observability.j1_timeline
      where workspace = $1 and occurred_at >= $2 and event_type = 'UPGRADE_QUOTE_CREATED'`, [fixtures.member.slug, since]);
    assert.equal(rows.length, 0, "A verification quote already exists in this fixture. Reuse its trace without creating a duplicate.");
  };
  await assertFreshFixture();
  const { accounts } = JSON.parse(await privateRead(accountsPath));
  const { token } = await accessToken({ api: target.profile.SUPABASE_URL, anon: target.profile.SUPABASE_PUBLISHABLE_KEY }, accounts.owner);
  app = await startApp({ port: 3338 });
  assert.equal(app.origin, "http://127.0.0.1:3338");
  const context = await fetch(`${app.origin}/api/workspaces/${fixtures.member.slug}/subscription-context`, {
    headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(8000),
  });
  assert.equal(context.status, 200, "Fixture subscription context");
  const subscription = await context.json();
  assert.equal(subscription.subscription_id, fixtures.member.subscription, "Original scoped fixture only");
  assert.equal(subscription.current_plan_id, "TIER_BASIC", "Fixture must start on Basic");
  assert.equal(subscription.open_change, null, "Fixture must have no open change.");

  const credentials = parseEnv(await privateRead(new URL("./.local/runtime.env", import.meta.url)));
  stage = "Grafana sign-in";
  browser = await launchChrome();
  const page = await browser.newPage({ viewport: { width: 1536, height: 1120 }, timezoneId: "UTC" });
  page.setDefaultTimeout(15_000);
  await page.goto(`${origin}/login`);
  await page.locator('input[name="user"]').fill("admin");
  await page.locator('input[name="password"]').fill(credentials.APPROVEFLOW_J1_GRAFANA_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.waitForURL((url) => url.pathname !== "/login");
  stage = "initial dashboard read";
  const dashboard = new URL(`/d/${dashboardUid}`, origin);
  dashboard.searchParams.set("var-workspace", fixtures.member.slug);
  dashboard.searchParams.set("var-correlation", "latest");
  dashboard.searchParams.set("refresh", "5s");
  const hostedQueries = (response) => {
    const url = new URL(response.url());
    return url.origin === origin && url.pathname === "/api/ds/query" && response.ok() &&
      (response.request().postDataJSON()?.queries ?? []).some((query) => query.datasource?.uid === datasourceUid &&
        query.rawSql?.includes("Previous state"));
  };
  const initial = page.waitForResponse(hostedQueries, { timeout: 15_000 });
  await Promise.all([initial, page.goto(dashboard.href)]);
  await page.getByRole("heading", { name: "Transaction timeline", exact: true }).waitFor();
  let navigations = 0;
  page.on("framenavigated", (frame) => { if (frame === page.mainFrame()) navigations++; });

  const expected = { correlation: null, acceptedAt: null };
  // Watch before creating the quote so the scheduled refresh cannot race past the listener.
  const detected = page.waitForResponse(async (response) => {
    if (!hostedQueries(response)) return false;
    const body = await response.json();
    const frames = Object.values(body.results).flatMap(({ frames }) => frames ?? []);
    return expected.correlation && frames.some(({ data, schema }) => {
      const eventColumn = schema.fields.findIndex((field) => field.name === "Event");
      const correlationColumn = schema.fields.findIndex((field) => field.name === "Correlation ID");
      return data.values[eventColumn]?.some((event, row) => event === "UPGRADE_QUOTE_CREATED" &&
        data.values[correlationColumn]?.[row] === expected.correlation);
    });
  }, { timeout: 18_000 });
  detected.catch(() => {});

  stage = "fixture quote";
  await assertFreshFixture();
  const quote = await fetch(`${app.origin}/api/subscriptions/${fixtures.member.subscription}/change-previews`, {
    method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ target_plan_id: "TIER_PRO" }), signal: AbortSignal.timeout(8000),
  });
  assert.equal(quote.status, 200, "One simulated upgrade quote through the Customer App API");
  expected.acceptedAt = Date.now();
  expected.correlation = quote.headers.get("x-correlation-id");
  assert.match(expected.correlation ?? "", uuid, "Generated quote correlation ID");
  report.correlationId = expected.correlation;
  stage = "dashboard auto-refresh";
  await detected;
  report.dataRefreshMs = Date.now() - expected.acceptedAt;
  await page.getByText(expected.correlation, { exact: true }).first().waitFor();
  await page.getByText("QUOTE_ONLY", { exact: true }).first().waitFor();
  assert.ok(report.dataRefreshMs <= 10_000, "New event must appear within two refresh intervals.");
  assert.equal(navigations, 0, "Dashboard refreshed without a page reload.");
  const { rows } = await reader.query(`select event_id::text, event_type, change_request_id
    from approveflow_observability.j1_timeline where workspace = $1 and correlation_id = $2`,
    [fixtures.member.slug, expected.correlation]);
  assert.equal(rows.length, 1, "One new event in the approved fixture");
  assert.equal(rows[0].event_type, "UPGRADE_QUOTE_CREATED");
  assert.equal(rows[0].change_request_id, null, "The freshness quote must not create an SCR.");
  report.eventId = rows[0].event_id;
  report.noManualReload = true;
  report.quoteOnly = true;
  if (screenshotPath) await page.screenshot({ path: screenshotPath });
  report.result = "PASS";
} catch (error) {
  report.failure = error.name === "AssertionError" ? error.message.split("\n")[0] : error.name;
  report.stage = stage;
  process.exitCode = 1;
} finally {
  await Promise.allSettled([reader?.end(), browser?.close(), app?.stop()]);
  console.log(JSON.stringify(report, null, 2));
}
