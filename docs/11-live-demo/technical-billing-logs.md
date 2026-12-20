# Journey 1 · Local billing logs with Alloy and Loki

17 December 2026 ICT · **Local integration PASS.** Alloy ingested real HTTP 200 and 401 records from a read-only test against an existing local UAT-04 fixture. Loki returned both records by request ID and matched the successful read to the PostgreSQL trace by correlation ID. Both records were found in **2,718 ms**. [Sanitized ingestion evidence](evidence/technical-billing-logs/local-ingestion.json)

The spool also accepts [AP Support runtime records](ap-support-observability.md). Include `event="billing.http"` when querying billing logs from the shared local stream.

## 1) Goal

Look up technical billing requests by request ID and connect them to committed Journey 1 events when a correlation ID is available.

## 2) Role in pipeline

The Customer App emits `billing.http` records to stdout. The spool copies approved fields to the local file watched by Alloy. Alloy forwards them to Loki. PostgreSQL remains the source for the committed subscription timeline.

## 3) Input

The demo app's stdout or a captured JSONL stream and the `billing.jsonl` path mounted in the existing local Alloy service. [Spool script](../../observability/billing-log-spool.mjs)

```sh
node observability/billing-log-spool.mjs "$BILLING_LOG_SPOOL" < "$APP_STDOUT_LOG"
```

## 4) Output

Local Loki entries contain collection time, HTTP operation, status, request ID and optional correlation and error codes. Filter `service="approveflow-web"`, `environment="local"`, `stream="live"`, then parse the JSON and filter on `request_id` or `correlation_id`. The evidence contains both tested selectors.

## 5) Core logic

Accept valid `billing.http` lines for known operations. Copy only allowlisted fields and timestamp the accepted record for Alloy. A malformed line and an extra-field sentinel were discarded by the spool test.

## 6) Dependencies

Node.js, a writable owner-only spool, the existing Alloy file pipeline and local Loki. The verification reused their running configuration. [Alloy file input](https://grafana.com/docs/alloy/latest/reference/components/loki/loki.source.file/) · [LogQL log queries](https://grafana.com/docs/loki/latest/query/log_queries/)

## 7) Failure modes

A stale path or stopped Alloy prevents ingestion. An auth error can have a request ID with no correlation ID, as the HTTP 401 test demonstrated. Verification covered local ingestion and querying. Continuous collection across app restarts and an additional Grafana log panel remain outside this run.
