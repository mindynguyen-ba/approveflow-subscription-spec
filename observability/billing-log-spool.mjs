import { constants } from "node:fs";
import { open } from "node:fs/promises";
import { basename, resolve } from "node:path";
import { createInterface } from "node:readline";

const destination = process.argv[2];
if (!destination || basename(destination) !== "billing.jsonl") {
  throw new Error("Provide the billing.jsonl path watched by local Alloy.");
}

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const code = /^[A-Z0-9_]{1,64}$/;
const operations = new Set([
  "context", "preview", "confirm", "status", "retry-payment", "retry-activation",
  "payment-webhook", "checkout", "simulate-payment", "sign-in", "sign-out",
]);
const supportCategories = new Set([
  "none", "configuration", "request_rejected", "application_error", "app_rate_limit", "provider_quota",
  "provider_unavailable", "provider_rejected", "provider_timeout", "provider_transport",
  "provider_invalid_response", "request_cancelled",
]);
const isHttpStatus = (value) => Number.isInteger(value) && value >= 100 && value <= 599;
const { O_APPEND, O_CREAT, O_NOFOLLOW, O_WRONLY } = constants;
const log = await open(resolve(destination), O_APPEND | O_CREAT | O_NOFOLLOW | O_WRONLY, 0o600);
const input = createInterface({ input: process.stdin, crlfDelay: Infinity });

try {
  const file = await log.stat();
  if (!file.isFile() || file.uid !== process.getuid() || (file.mode & 0o077) !== 0) {
    throw new Error("The billing log must be an owner-only regular file.");
  }
  for await (const line of input) {
    if (line.length > 4096) continue;
    let record;
    try { record = JSON.parse(line); } catch { continue; }
    if (typeof record?.request_id !== "string" || !uuid.test(record.request_id) || !isHttpStatus(record.status)) continue;

    const { request_id, operation, status, correlation_id, error_code, database_code } = record;
    if (record.event === "billing.http" && operations.has(operation)) {
      await log.appendFile(JSON.stringify({ ts: new Date().toISOString(), event: "billing.http", request_id, operation, status,
        ...(typeof correlation_id === "string" && uuid.test(correlation_id) && { correlation_id }),
        ...(typeof error_code === "string" && code.test(error_code) && { error_code }),
        ...(typeof database_code === "string" && code.test(database_code) && { database_code }),
      }) + "\n");
    } else if (record.event === "support.http") {
      const { ts, latency_ms, error_category, provider_status } = record;
      if (typeof ts !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(ts) ||
        !Number.isFinite(Date.parse(ts)) || !Number.isSafeInteger(latency_ms) || latency_ms < 0 ||
        !supportCategories.has(error_category)) continue;
      await log.appendFile(JSON.stringify({ ts, event: "support.http", request_id, status, latency_ms, error_category,
        ...(isHttpStatus(provider_status) && { provider_status }),
      }) + "\n");
    }
  }
} finally {
  input.close();
  await log.close();
}
