import assert from "node:assert/strict";
import { createHmac, randomBytes } from "node:crypto";
import { test } from "node:test";
import { billingConfig } from "../src/lib/server/billing/infrastructure";
import { GET, POST } from "../src/app/api/[...billing]/route";

const callbackSecret = randomBytes(32).toString("hex");
Object.assign(process.env, {
  APPROVEFLOW_DEMO_BILLING: "1",
  APPROVEFLOW_DATABASE_URL: "postgresql://127.0.0.1:54322/postgres",
  SUPABASE_URL: "http://127.0.0.1:54321",
  SUPABASE_PUBLISHABLE_KEY: "local-test-only",
  APPROVEFLOW_APP_ORIGIN: "http://127.0.0.1:3000",
  APPROVEFLOW_QUOTE_SECRET: randomBytes(32).toString("hex"),
  DEMO_CALLBACK_SECRET: callbackSecret,
});

const origin = process.env.APPROVEFLOW_APP_ORIGIN;
const params = (path: string) =>
  ({ params: Promise.resolve({ billing: path.split("/") }) });

function signature(timestamp: string, body: string) {
  return createHmac("sha256", callbackSecret)
    .update(`${timestamp}.${body}`)
    .digest("hex");
}

function callback(body: string, timestamp: string, proof?: string) {
  const path = "webhooks/payment-results";
  const headers = new Headers({ "x-payment-timestamp": timestamp });
  if (proof) headers.set("x-payment-signature", proof);
  return POST(
    new Request(`${origin}/api/${path}`, { method: "POST", body, headers }),
    params(path),
  );
}

async function expectError(response: Response, status: number, code: string) {
  assert.equal(response.status, status);
  assert.equal((await response.json()).error_code, code);
  assert.match(response.headers.get("x-request-id") ?? "", /^[0-9a-f-]{36}$/);
  assert.equal(response.headers.get("cache-control"), "no-store");
}

test("Billing context requires a session before contacting storage", async () => {
  const path = "workspaces/studio-agency/subscription-context";
  const response = await GET(new Request(`${origin}/api/${path}`), params(path));
  await expectError(response, 401, "AUTH_SESSION_REQUIRED");
});

test("Billing command rejects a foreign browser origin", async () => {
  const path = "billing/session/end";
  const request = new Request(`${origin}/api/${path}`, {
    method: "POST",
    headers: { origin: "https://example.com" },
  });
  await expectError(await POST(request, params(path)), 403, "ORIGIN_FORBIDDEN");
});

test("Webhook rejects unsigned and stale callbacks before parsing", async () => {
  const body = "{}";
  const now = Math.floor(Date.now() / 1000);
  const stale = String(now - 360);
  await expectError(await callback(body, String(now)), 401, "PAYMENT_CALLBACK_SIGNATURE_INVALID");
  await expectError(
    await callback(body, stale, signature(stale, body)),
    401,
    "PAYMENT_CALLBACK_SIGNATURE_INVALID",
  );
});

test("Webhook verifies the original body bytes and validates signed payloads", async () => {
  const malformed = "{";
  const now = String(Math.floor(Date.now() / 1000));
  const proof = signature(now, malformed);
  await expectError(
    await callback(malformed + " ", now, proof),
    401,
    "PAYMENT_CALLBACK_SIGNATURE_INVALID",
  );
  await expectError(await callback(malformed, now, proof), 400, "INVALID_REQUEST");
});

test("Preview billing requires a dedicated fixture and certificate-verified runtime role", (t) => {
  const project = "abcdefghijklmnopqrst";
  const database = `postgresql://approveflow_hosted_api.${project}:test-only@aws-0-test-1.pooler.supabase.com:5432/postgres`;
  const ca = "-----BEGIN CERTIFICATE-----\ntest-only\n-----END CERTIFICATE-----";
  const slug = "uat-r1-rc2-basic-po-review-01";
  const values = {
    VERCEL_ENV: "preview",
    SUPABASE_URL: `https://${project}.supabase.co`,
    APPROVEFLOW_APP_ORIGIN: "https://preview.example.com",
    APPROVEFLOW_DATABASE_URL: database,
    APPROVEFLOW_PREVIEW_DB_CA: ca,
    APPROVEFLOW_DEMO_WORKSPACE_SLUG: slug,
  };
  const previous = Object.fromEntries(Object.keys(values).map((key) => [key, process.env[key]]));
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  Object.assign(process.env, values);
  assert.equal(billingConfig().workspace, slug);
  assert.deepEqual(billingConfig().ssl, { ca, rejectUnauthorized: true });

  for (const [key, value] of [
    ["APPROVEFLOW_DEMO_WORKSPACE_SLUG", undefined],
    ["APPROVEFLOW_DEMO_WORKSPACE_SLUG", "studio-agency"],
    ["APPROVEFLOW_PREVIEW_DB_CA", undefined],
    ["APPROVEFLOW_DATABASE_URL", database + "?sslmode=no-verify"],
    ["APPROVEFLOW_DATABASE_URL", database.replace("approveflow_hosted_api.", "postgres.")],
    ["APPROVEFLOW_DATABASE_URL", database.replace(project, "aaaaaaaaaaaaaaaaaaaa")],
    ["APPROVEFLOW_APP_ORIGIN", "http://preview.example.com"],
  ] as const) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
    assert.throws(billingConfig, { status: 503 });
    process.env[key] = values[key];
  }
});
