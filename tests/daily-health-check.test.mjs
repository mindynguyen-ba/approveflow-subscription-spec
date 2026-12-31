import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { monitor } from "../scripts/daily-health-check.mjs";

const env = {
  APPROVEFLOW_APP_ORIGIN: "https://example.vercel.app",
  SUPABASE_URL: "https://abcdefghijklmnopqrst.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test_only_do_not_log",
};
const html = "<title>ApproveFlow | Agency workspace</title>Read-only showcase Plans &amp; usage";
const router = { error_code: "ROUTE_NOT_FOUND", message: "This billing action is unavailable." };
const front = "/plans";
const api = "/api/monitoring-probe";
const db = "/storage/v1/bucket";
const page = (body, status = 200) => new Response(body, { status, headers: { "content-type": "text/html" } });
const healthy = {
  [front]: () => page(html),
  [api]: () => Response.json(router, { status: 404 }),
  [db]: () => Response.json([]),
};

async function simulate(overrides = {}, config = env) {
  const calls = [];
  const delays = [];
  const result = await monitor(config, async (url, options) => {
    const target = new URL(url);
    calls.push({ target, options });
    const path = target.pathname;
    return (overrides[path] ?? healthy[path])();
  }, async ms => { delays.push(ms); });
  return { ...result, calls, delays };
}

test("one marked GET per service, scoped key, no writes, empty RLS result accepted", async () => {
  const { summary, calls, exitCode, delays } = await simulate();
  assert.equal(exitCode, 0);
  assert.match(summary, /Demo · PASS/);
  assert.match(summary, /UTC .* Vietnam/);
  assert.match(summary, /router only\) \| PASS \| 404/);
  assert.doesNotMatch(summary, /sb_publishable|supabase\.co|example\.vercel/);
  assert.deepEqual(delays, []);
  assert.deepEqual(calls.map(c => c.target.pathname), [front, api, db]);
  for (const { target, options } of calls) {
    const database = target.pathname === db;
    assert.equal(target.origin, database ? env.SUPABASE_URL : env.APPROVEFLOW_APP_ORIGIN);
    assert.equal(options.method, "GET");
    assert.equal(options.body, undefined);
    assert.equal(options.redirect, "manual");
    assert.ok(options.signal instanceof AbortSignal);
    assert.equal(options.headers["User-Agent"], "ApproveFlow-HealthCheck/1.0");
    assert.equal(options.headers["X-Monitoring-Source"], "github-actions");
    assert.match(options.headers["Cache-Control"], /no-store/);
    assert.equal(options.headers.apikey, database ? env.SUPABASE_PUBLISHABLE_KEY : undefined);
    if (database) {
      assert.equal(target.searchParams.get("limit"), "1");
      assert.match(target.searchParams.get("search"), /^approveflow-health-[\da-f-]{36}$/);
    }
  }
});

for (const [path, reason] of [[front, "FRONTEND_UNAVAILABLE"], [api, "API_UNAVAILABLE"], [db, "DATABASE_UNAVAILABLE"]]) {
  test(`${reason} retries only that endpoint and still checks the others`, async () => {
    const { summary, calls, delays, exitCode } = await simulate({
      [path]: () => new Response("private provider response", { status: 503 }),
    });
    assert.equal(exitCode, 1);
    assert.match(summary, /Demo · FAIL/);
    assert.ok(summary.includes(`| FAIL | 503 | `) && summary.includes(`| 3 | ${reason} |`));
    assert.equal(summary.match(/\| PASS \|/g).length, 2);
    assert.doesNotMatch(summary, /private provider response/);
    assert.deepEqual(delays, [1000, 2000, 4000]);
    assert.equal(calls.length, 6);
    const attempts = calls.filter(c => c.target.pathname === path);
    assert.equal(attempts.length, 4);
    if (path !== front) assert.equal(new Set(attempts.map(c => c.target.href)).size, 4);
  });
}

test("transport failure and timeout recover after backoff", async () => {
  let count = 0;
  const { summary, delays, exitCode } = await simulate({
    [db]: () => {
      if (++count === 1) throw new DOMException("private timeout", "TimeoutError");
      if (count === 2) throw new TypeError("private network error");
      return Response.json([]);
    },
  });
  assert.deepEqual(delays, [1000, 2000]);
  assert.equal(exitCode, 0);
  assert.match(summary, /Storage\) \| PASS \| 200 \| \d+ ms \| 2/);
  assert.doesNotMatch(summary, /private/);
});

test("timeout budget covers the request, and exhaustion is fatal and sanitized", async t => {
  const timeout = t.mock.method(AbortSignal, "timeout", () => AbortSignal.abort());
  const { summary, exitCode, delays } = await simulate({
    [api]: () => { throw Error("secret marker"); },
  });
  assert.ok(timeout.mock.calls.every(c => c.arguments[0] === 12_000));
  assert.equal(exitCode, 1);
  assert.match(summary, /REQUEST_TIMEOUT/);
  assert.doesNotMatch(summary, /secret marker/);
  assert.equal(delays.length, 3);
});

test("no retries for authentication or configuration errors, no body or key disclosure", async () => {
  for (const status of [400, 401, 403]) {
    const { summary, exitCode, delays } = await simulate({
      [db]: () => Response.json({ error: env.SUPABASE_PUBLISHABLE_KEY }, { status }),
    });
    assert.equal(exitCode, 1);
    assert.match(summary, status === 400 ? /CONFIGURATION_ERROR/ : /AUTHENTICATION_ERROR/);
    assert.doesNotMatch(summary, /sb_publishable/);
    assert.deepEqual(delays, []);
  }
});

test("reject redirects, error pages, wrong API contracts, cache hits and unexpected database data", async () => {
  for (const [path, response] of [
    [front, () => Response.redirect("https://example.org")],
    [front, () => page("Sign in")],
    [front, () => page(html + " __next_error__")],
    [front, () => page(html.repeat(8000))],
    [api, () => Response.json({ error: "private marker" })],
    [api, () => Response.json(router)],
    [api, () => Response.json({ error_code: "NOT_FOUND" }, { status: 404 })],
    [api, () => page("Missing", 404)],
    [db, () => Response.json({ error: "private marker" })],
    [db, () => Response.json([{ id: "private marker" }])],
    [db, () => Response.json([], { headers: { "cf-cache-status": "HIT" } })],
    [db, () => Response.json([], { headers: { age: "7" } })],
    [db, () => new Response("private marker", { headers: { "content-type": "application/json" } })],
  ]) {
    const { summary, calls, delays, exitCode } = await simulate({ [path]: response });
    assert.equal(exitCode, 1);
    assert.match(summary, /INVALID_RESPONSE/);
    assert.doesNotMatch(summary, /private marker/);
    assert.equal(calls.length, 3);
    assert.deepEqual(delays, []);
  }
});

test("missing, unsafe or privileged configuration skips only the affected requests", async () => {
  for (const invalid of [
    { SUPABASE_URL: "" }, { SUPABASE_URL: env.SUPABASE_URL + ".example.org" },
    { SUPABASE_PUBLISHABLE_KEY: "" }, { SUPABASE_PUBLISHABLE_KEY: "sb_secret_fake" },
    { SUPABASE_PUBLISHABLE_KEY: "fake.jwt.key" },
    { APPROVEFLOW_APP_ORIGIN: "http://localhost" },
  ]) {
    const { calls, summary, exitCode } = await simulate({}, { ...env, ...invalid });
    assert.equal(exitCode, 1);
    assert.match(summary, /Demo · UNVERIFIED/);
    assert.match(summary, /CONFIGURATION_ERROR/);
    assert.deepEqual(calls.map(c => c.target.pathname), invalid.APPROVEFLOW_APP_ORIGIN ? [db] : [front, api]);
  }
});

test("CLI writes only the sanitized summary and fails closed without configuration", t => {
  const dir = mkdtempSync(join(tmpdir(), "approveflow-summary-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const file = join(dir, "summary");
  const result = spawnSync(process.execPath, ["scripts/daily-health-check.mjs"], {
    env: { GITHUB_STEP_SUMMARY: file }, encoding: "utf8",
  });
  assert.equal(result.status, 1);
  assert.equal(result.stdout + result.stderr, "");
  assert.equal(readFileSync(file, "utf8").match(/\| UNVERIFIED \|/g).length, 3);
});
