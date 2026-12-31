import { randomUUID } from "node:crypto";
import { appendFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const recovery = {
  FRONTEND_UNAVAILABLE: "Check the Vercel deployment and domain.",
  API_UNAVAILABLE: "Check Vercel function health and routing.",
  DATABASE_UNAVAILABLE: "Check Supabase project status, Storage and Postgres.",
  AUTHENTICATION_ERROR: "Check deployment access or the project publishable key.",
  CONFIGURATION_ERROR: "Check Actions settings and endpoint access. Keep RLS intact.",
  REQUEST_TIMEOUT: "Check provider latency and rerun.",
  INVALID_RESPONSE: "Check redirects, caching and the deployed response contract.",
};

function probes({ APPROVEFLOW_APP_ORIGIN: app, SUPABASE_URL: db, SUPABASE_PUBLISHABLE_KEY: key }) {
  const validApp = /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(app);
  const validDb = /^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(db)
    && /^sb_publishable_[\w-]+$/.test(key);
  return [
    {
      name: "Frontend", unavailable: "FRONTEND_UNAVAILABLE", configured: validApp,
      url: () => app + "/plans", status: 200, type: "text/html",
      validate: html => html.includes("<title>ApproveFlow | Agency workspace</title>")
        && html.includes("Read-only showcase") && html.includes("Plans &amp; usage")
        && !/__next_error__|NEXT_HTTP_ERROR_FALLBACK|Application error:|Internal Server Error/i.test(html),
    },
    {
      // The catch-all returns before billing logs, authentication or business operations.
      name: "Backend API (router only)", unavailable: "API_UNAVAILABLE", configured: validApp,
      url: () => app + "/api/monitoring-probe?check=" + randomUUID(),
      status: 404, type: "application/json",
      validate: body => {
        const data = JSON.parse(body);
        return data?.error_code === "ROUTE_NOT_FOUND"
          && data.message === "This billing action is unavailable." && Object.keys(data).length === 2;
      },
    },
    {
      // Storage listBuckets issues a scoped SELECT. A fresh search should match no bucket.
      name: "Database (via Storage)", unavailable: "DATABASE_UNAVAILABLE", configured: validDb,
      url: () => db + "/storage/v1/bucket?limit=1&search=approveflow-health-" + randomUUID(),
      headers: { apikey: key }, status: 200, type: "application/json",
      validate: body => {
        const rows = JSON.parse(body);
        return Array.isArray(rows) && rows.length === 0;
      },
    },
  ];
}

function cached(headers) {
  return Number(headers.get("age")) > 0
    || ["x-vercel-cache", "cf-cache-status", "x-cache"].some(
      name => /hit|stale/i.test(headers.get(name)));
}

async function attempt(probe, request) {
  const signal = AbortSignal.timeout(12_000);
  let response;
  try {
    response = await request(probe.url(), {
      method: "GET", redirect: "manual", signal,
      headers: {
        "User-Agent": "ApproveFlow-HealthCheck/1.0",
        "X-Monitoring-Source": "github-actions",
        "Cache-Control": "no-cache, no-store",
        Accept: probe.type,
        ...probe.headers,
      },
    });
    const { status, headers } = response;
    if (status !== probe.status) {
      if ([401, 403].includes(status)) return { reason: "AUTHENTICATION_ERROR", status };
      if ([408, 504].includes(status)) return { reason: "REQUEST_TIMEOUT", status, retry: true };
      if ([429, 500, 502, 503].includes(status)) return { reason: probe.unavailable, status, retry: true };
      if ([400, 405, 422].includes(status)) return { reason: "CONFIGURATION_ERROR", status };
      return { reason: status === 404 || status >= 500 ? probe.unavailable : "INVALID_RESPONSE", status };
    }
    if (headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== probe.type
        || response.redirected || headers.has("location")
        || (probe.type === "application/json" && cached(headers))) {
      return { reason: "INVALID_RESPONSE", status };
    }
    const limit = probe.type === "text/html" ? 512 * 1024 : 4096;
    let size = 0;
    const chunks = [];
    for await (const chunk of response.body ?? []) {
      size += chunk.length;
      if (size > limit) return { reason: "INVALID_RESPONSE", status };
      chunks.push(chunk);
    }
    if (!probe.validate(Buffer.concat(chunks).toString("utf8"))) return { reason: "INVALID_RESPONSE", status };
    return { status };
  } catch (error) {
    // Never serialize exception details, provider bodies, headers or configured URLs.
    if (error instanceof SyntaxError) return { reason: "INVALID_RESPONSE", status: response?.status };
    if (signal.aborted || error.name === "TimeoutError" || error.cause?.code === "UND_ERR_CONNECT_TIMEOUT") {
      return { reason: "REQUEST_TIMEOUT", retry: true };
    }
    if (/CERT|TLS|INVALID_URL/.test(error.cause?.code)) return { reason: "CONFIGURATION_ERROR" };
    return { reason: probe.unavailable, retry: true };
  } finally {
    if (response?.body && !response.bodyUsed) await response.body.cancel().catch(() => {});
  }
}

async function check(probe, request, wait) {
  const { name } = probe;
  if (!probe.configured) {
    return { name, state: "UNVERIFIED", reason: "CONFIGURATION_ERROR", retries: 0 };
  }
  for (let retries = 0; ; retries++) {
    const start = performance.now();
    const { reason, retry, status } = await attempt(probe, request);
    const ms = Math.round(performance.now() - start);
    if (!retry || retries === 3) {
      return { name, state: reason ? "FAIL" : "PASS", reason, status, ms, retries };
    }
    await wait(1000 * 2 ** retries);
  }
}

export async function monitor(env, request = fetch, wait = sleep) {
  const utc = new Date();
  const ict = new Date(utc.getTime() + 7 * 3600_000).toISOString().slice(0, 19);
  const results = await Promise.all(probes(env).map(probe => check(probe, request, wait)));
  const overall = results.some(r => r.state === "FAIL") ? "FAIL"
    : results.some(r => r.state === "UNVERIFIED") ? "UNVERIFIED" : "PASS";
  const summary = [
    `## ApproveFlow Demo · ${overall}`,
    "Public Vercel showcase and hosted Supabase demo",
    "",
    `Started ${utc.toISOString()} UTC · ${ict} Vietnam (UTC+07:00)`,
    "",
    "| Check | Status | HTTP | Last attempt | Retries | Reason | Recovery |",
    "| --- | --- | --- | --- | --- | --- | --- |",
    ...results.map(({ name, state, status, ms, retries, reason }) =>
      `| ${name} | ${state} | ${status ?? "—"} | ${ms == null ? "—" : ms + " ms"} | ${retries} | ${reason ?? "—"} | ${recovery[reason] ?? "—"} |`),
    "",
    "Router expects the showcase's specific JSON 404. Billing and protected workflows are outside this check.",
    "",
  ].join("\n");
  return { summary, exitCode: overall === "PASS" ? 0 : 1 };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { summary, exitCode } = await monitor(process.env);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  else console.log(summary);
  process.exitCode = exitCode;
}
