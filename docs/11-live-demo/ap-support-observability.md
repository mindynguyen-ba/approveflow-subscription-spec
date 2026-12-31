# AP Support · Local error observability

17–18 December 2026 ICT · The AP Support API now emits a structured completion record and returns the same `X-Request-ID` to the browser. The current Subscription Operations dashboard includes an AP Support section backed by local Loki. [Open Grafana](http://127.0.0.1:3003/d/approveflow-j1-hosted/approveflow-c2b7-subscription-operations) · [Controlled verification evidence](evidence/ap-support-observability/verification.json)

## 1) Goal

Trace an AP Support failure from the reference shown in the Customer App to a Loki record. The record identifies the failure category, HTTP status, and server response latency.

## 2) Role in pipeline

`POST /api/support` emits a completion record to app stdout. The existing log spool filters records before Alloy forwards them to Loki. Grafana queries `event="support.http"` independently of the existing `billing.http` panels. [Alloy file input](https://grafana.com/docs/alloy/latest/reference/components/loki/loki.source.file/) · [Loki metric queries](https://grafana.com/docs/loki/latest/query/metric_queries/)

## 3) Input

The app generates its own request ID and measures elapsed server time. Logs allow `ts`, `event`, `request_id`, `status`, `latency_ms`, `error_category`, and `provider_status` when available. The payload carries no API key, prompt, reply, provider error body, token, user identity, or workspace data.

Use the existing Alloy-mounted `billing.jsonl` destination to capture a local app's stdout. [Spool configuration](technical-billing-logs.md)

```sh
node observability/billing-log-spool.mjs "$BILLING_LOG_SPOOL" < "$APP_STDOUT_LOG"
```

## 4) Output

- The AP Support alert displays customer-friendly copy for timeout, quota and unavailable responses, with the request ID when present. The existing Retry action remains available.
- In Loki, filter the local web stream by `event` and the displayed ID. Grafana shows request count, HTTP 5xx count, p95 response latency, and recent errors for the selected time range.

```logql
{service="approveflow-web",environment="local",stream="live"} | json | event="support.http" | request_id="<request-id>"
```

| Verification | Result |
| --- | --- |
| HTTP and browser | **PASS.** Provider 503, quota 429, invalid answer, transport failure, and timeout 504 produced distinct categories and matching response request IDs. Browser Retry recovered to 200 after the controlled timeout. The seventh request was blocked by the app limit. |
| Alloy, Loki, and privacy | **PASS.** Seven AP Support records and two billing context records matched by request ID. Runtime and spool checks found zero private test markers. |
| Grafana | **PASS.** Queries through its Loki datasource returned seven AP Support requests, four HTTP 5xx responses, p95 latency of about 8.42 seconds and six error rows in the controlled window. Existing dashboard panels and filters passed an equality check after the update. |
| Billing isolation | **PASS.** Billing context returned HTTP 200 with the same values before and after the faults. A separate billing regression on the same build passed 65 HTTP checks and 15 SQL checks, including activation retries and recovery after interrupted activation. |

## 5) Core logic

Classify errors using the path that handled them and the numeric provider status where available. Log only the classification and safe metadata, then let the UI select a fixed error message from the app's status. The same request ID connects the response, runtime output, and Loki.

## 6) Dependencies

The local Customer App, Alloy, Loki and the Grafana Loki datasource. The controlled verification uses real local Supabase and replaces only the Gemini transport. Continuous collection requires sending the running app's stdout through the spool.

## 7) Failure modes

A missing spool connection leaves the structured record in app stdout. A missing or invalid record fails the allowlist checks. A time range without support events leaves the latency panel empty. The original historical 503 remains an open known issue. [Prior investigation](activation-503-investigation.md)
