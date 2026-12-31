import assert from "node:assert/strict";
import test from "node:test";
import { Pool } from "pg";
import { GET, POST } from "../src/app/api/[...billing]/route";
import { POST as support } from "../src/app/api/support/route";

test("Vercel production blocks every protected API before any auth or service access", async (t) => {
  const origin = "http://localhost:3000";
  const fixture = "11111111-1111-4111-8111-111111111111";
  const before = { ...process.env };
  Object.assign(process.env, {
    VERCEL: "1",
    VERCEL_ENV: "production",
    APPROVEFLOW_DEMO_BILLING: "1",
    APPROVEFLOW_DATABASE_URL: "postgresql://localhost:1/postgres",
    APPROVEFLOW_APP_ORIGIN: origin,
    APPROVEFLOW_QUOTE_SECRET: "synthetic-quote".repeat(3),
    DEMO_CALLBACK_SECRET: "synthetic-callback".repeat(3),
    SUPABASE_URL: "http://localhost:1",
    SUPABASE_PUBLISHABLE_KEY: "synthetic-auth-key",
    GEMINI_API_KEY: "synthetic-gemini-key",
  });
  t.after(() => {
    for (const key of Object.keys(process.env)) if (!(key in before)) delete process.env[key];
    Object.assign(process.env, before);
  });
  const outgoing = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 500 }));
  const database = t.mock.method(Pool.prototype, "connect", () => {
    throw new Error("Public runtime must not acquire a database connection");
  });
  const endpoints = [
    ["GET", "workspaces/uat-synthetic-private/subscription-context"],
    ["GET", `change-requests/${fixture}`],
    ["GET", `sandbox/payment-attempts/${fixture}`],
    ["POST", "billing/session"],
    ["POST", "billing/session/end"],
    ["POST", `subscriptions/${fixture}/change-previews`],
    ["POST", `subscriptions/${fixture}/change-requests`],
    ["POST", `change-requests/${fixture}/payment-attempts`],
    ["POST", `change-requests/${fixture}/activation-attempts`],
    ["POST", `sandbox/payment-attempts/${fixture}/complete`],
    ["POST", "webhooks/payment-results"],
  ] as const;

  function request(path: string, method: string) {
    return new Request(`${origin}/api/${path}`, {
      method,
      headers: { origin, cookie: "approveflow_access=synthetic-session" },
      body: method === "POST" ? "{}" : undefined,
    });
  }

  for (const [method, path] of endpoints) {
    const handler = method === "GET" ? GET : POST;
    const response = await handler(request(path, method), { params: Promise.resolve({ billing: path.split("/") }) });
    assert.equal(response.status, 503, path);
    assert.equal((await response.json()).error_code, "BILLING_UNAVAILABLE", path);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("set-cookie"), null);
  }
  assert.equal((await support(request("support", "POST"))).status, 503);
  assert.equal(outgoing.mock.callCount(), 0);
  assert.equal(database.mock.callCount(), 0);
});
