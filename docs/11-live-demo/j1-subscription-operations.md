# ApproveFlow · Subscription Operations

## 1) Goal

Review Journey 1 upgrade operations and explain the US-03 payment-to-activation flow on a desktop screen.

### Product Owner–approved visual baseline

The [approved Grafana JSON](baselines/j1-subscription-operations.json) captures the dashboard saved as version 15 in Grafana 13.4.0. It retains all 27 panels and five section rows, including the five pastel lanes and Transaction Summary in panel 17. Both viewing modes use dashboard UID `approveflow-j1-hosted` and refresh every five seconds.

**Historical · Pre-release baseline decision.**

The Product Owner froze this baseline and accepted the five-second polling limit, including brief states that can fall between polls. The freeze covers the JSON, restore guide, existing evidence and reader permissions. Include them in the final Git synchronization and verify the JSON from the clean candidate checkout. Release remains **HOLD**.

| View | Use | Open |
| --- | --- | --- |
| Full Subscription Operations | Selected Transaction KPIs, trace, recorded transitions and recovery, Operations Overview, Recent Transactions, Technical Monitoring, Billing Logs, Investigation and AP Support | [Full dashboard · last 7 days](http://127.0.0.1:3003/d/approveflow-j1-hosted/approveflow-c2b7-subscription-operations?from=now-7d&to=now&timezone=Asia%2FHo_Chi_Minh&var-workspace=uat-browser-f463444a-human-happy&var-correlation=latest&refresh=5s) |
| Live System Trace kiosk | Portfolio walkthrough with the recorded UAT-04 recovery correlation | [Panel 17 · UAT-04 recovery](http://127.0.0.1:3003/d/approveflow-j1-hosted/approveflow-c2b7-subscription-operations?from=1797465600000&to=1797552000000&timezone=Asia%2FHo_Chi_Minh&var-workspace=uat-browser-f463444a-human-activation&var-correlation=300c0792-529f-4355-a367-521b382e859f&refresh=5s&viewPanel=17&kiosk=1) |

The full view link opens the supplied seven-day range and Happy Path workspace. The JSON retains the saved 24-hour default and workspace selection. Kiosk is a URL view of panel 17 within that same dashboard.

## 2) Role in pipeline

The billing runtime commits requests, payments, activation attempts and events to Supabase Cloud. Grafana reads the five scoped UAT workspaces. The existing Alloy pipeline forwards local billing HTTP records to Loki for technical investigation. [Hosted reader verification](j1-grafana-hosted-verification.md) · [Local technical log verification](technical-billing-logs.md)

## 3) Input

- The dashboard uses the existing hosted PostgreSQL datasource and a separate local Loki datasource. Samples from the Customer App are real runtime records in the UAT environment. The external billing provider remains the demo simulator.
- Trace controls accept a workspace and `latest` or a correlation UUID. The overview spans all five approved workspaces. An explicit correlation also narrows local Loki results to that UUID.

## 4) Output

- Five Stat panels show current plan, SCR status, successful payments, latest activation outcome and latest successful payment amount in its stored currency.
- Operations shows new upgrade SCRs, failed payment attempts, failed activation attempts and current pending SCRs. The time picker applies to transaction volume and failure counts. Pending now is a live snapshot.
- Technical monitoring shows response counts by HTTP status class and the exact code and request ID on each Loki log line.
- Recent transactions opens a selected correlation. Investigation retains the original request, timeline, payment and activation tables.

## 5) Core logic

Each state-transition bar represents one committed state event. Each activation bar represents one stored attempt. Green marks success, yellow marks pending work and red marks failure. HTTP status comes from the log record. [BR-UPG-01 and DT-UPG-01–04](../03-process-and-states/business-rules.md) · [Grafana Stat panels](https://grafana.com/docs/grafana/latest/visualizations/panels-visualizations/visualizations/stat/)

## 6) Dependencies

Local Grafana at `127.0.0.1:3003` needs its existing hosted datasource and access to `http://loki:3100` on the existing `approveflow-observability` Docker network. The current Grafana container is attached to that network. After recreating the container, reconnect it with `docker network connect approveflow-observability approveflow-j1-observability-grafana-1`.

To restore the approved layout on a matching Grafana instance, use **Dashboards → New → Import dashboard** and upload the [approved JSON](baselines/j1-subscription-operations.json). Keep UID `approveflow-j1-hosted` and choose the existing ApproveFlow folder. For an in-place restore, export a backup of the current dashboard first and target the same UID and folder. Grafana assigns the numeric ID and revision on import. [Grafana import documentation](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/import-dashboards/)

Restore against the existing datasource UIDs `approveflow-j1-hosted-postgres` and `approveflow-j1-loki-local`. The export keeps query and datasource references. Reader credentials, the approved workspace scope, and folder permissions are maintained by the existing Grafana and Supabase setup.

The Grafana 13.4.0 import check ran on a disposable local instance. Its exported model matched the baseline after ignoring the assigned numeric ID and revision. The check covered the panel and row layout, Canvas connections, queries, variables, and refresh setting. Runtime data and permissions were checked separately on the existing dashboard.

## 7) Failure modes

- A quote-only trace can show an SCR status without a current plan, successful payment or activation outcome. The request view supplies the plan when an SCR exists.
- Local HTTP logs only cover captured runtime traffic. A hosted correlation with no matching local log shows no technical data. The current runtime logs carry status codes but no measured request duration.
- The default window is the last 24 hours. Use the time picker to review older recorded UAT traces.

## Verification evidence

18 December 2026 ICT · Dashboard version 7 passed the hosted PostgreSQL comparison for UAT-02–04. The overview showed three upgrade SCRs, one payment failure, one activation failure and zero pending SCRs across five approved workspaces. The UAT-04 trace showed VND 98,117 settled once, with activation failed on the first attempt and applied on the second.

Chrome at 1536 × 960 observed two consecutive PostgreSQL refresh cycles without navigating. Two read-only status requests returned HTTP 200 and 401. Their logs reached the open Grafana panel 4,664 ms after the spool step started. The correlation drill-down isolated the matching HTTP 200 record.

- [Desktop selected transaction](evidence/j1-subscription-operations/selected-transaction.png) · [Operations overview](evidence/j1-subscription-operations/operations-overview.png) · [Technical monitoring](evidence/j1-subscription-operations/technical-monitoring.png) · [Investigation](evidence/j1-subscription-operations/investigation.png)
- [Read-only Supabase comparison](evidence/j1-subscription-operations/data-parity.json) · [Chrome 1536 × 960 and 5-second auto-refresh](evidence/j1-subscription-operations/desktop-refresh.json)

## Live System Trace

The native 16:9 Canvas follows the supplied infographic with five vertical pastel lanes for User, Frontend, Backend, Billing & Entitlement, and Database. Dashed arrows show expected BA handoffs. Cards marked **Recorded** use committed Supabase data for the selected workspace and correlation. Cards marked **Expected action** describe UI responsibilities. Activation follows the latest pending and callback specification. [AC-UPG-03.2 implementation](../10-implementation/j1-activation-callback-schema.md) · [Grafana Canvas](https://grafana.com/docs/grafana/latest/visualizations/panels-visualizations/visualizations/canvas/)

After verified payment, `ACTIVATION_PENDING` persists until an outcome is recorded. A recorded failure can be followed by a new attempt on the same SCR. A retry count requires a different stored attempt whose actual start follows a recorded failure completion. Resuming a pending attempt uses the same record. The panel displays the last committed event timestamp and leaves metrics empty when no trace matches.

- **Happy path · UAT-02** — one verified payment, zero activation failures, zero retries, one applied entitlement attempt. [Open recorded trace](http://127.0.0.1:3003/d/approveflow-j1-hosted/approveflow-c2b7-subscription-operations?viewPanel=17&kiosk=1&var-workspace=uat-browser-f463444a-human-happy&var-correlation=388b142e-c0cb-45a3-90b8-54b88fe8dae2&from=1797465600000&to=1797552000000) · [1920 × 1080 screenshot](evidence/j1-live-system-trace-redesign/happy-path.png)
- **Recovery · UAT-04** — one verified payment, one recorded activation failure, one retry, one applied entitlement attempt. [Open recorded trace](http://127.0.0.1:3003/d/approveflow-j1-hosted/approveflow-c2b7-subscription-operations?viewPanel=17&kiosk=1&var-workspace=uat-browser-f463444a-human-activation&var-correlation=300c0792-529f-4355-a367-521b382e859f&from=1797465600000&to=1797552000000) · [1920 × 1080 screenshot](evidence/j1-live-system-trace-redesign/uat-04-recovery.png)

Dashboard version 11 passed visual and read-only data checks for both traces. Chrome captured both Canvas frames at 1920 × 1080 and observed two automatic refreshes five seconds apart. The comparison matched all 26 other panels and five row headers, the Canvas query and datasource, and the dashboard variables. [Redesign verification](evidence/j1-live-system-trace-redesign/verification.json) · [Prior Canvas verification](evidence/j1-live-system-trace/verification.json)

### Desktop fit and path highlighting

Version 13 fits the full 1,088 × 612 diagram beneath the Grafana controls at both desktop sizes. Dotted links describe expected UI actions. Dashed links show inferred workflow connections, with color driven by the existing recorded payment and activation counts. UAT-02 highlights the first-attempt path. UAT-04 highlights failure, retry and apply, with one successful payment and two stored activation attempts.

| Scenario | Normal, 1920 × 1080 | Kiosk, 1920 × 1080 | Normal, 1536 × 960 | Kiosk, 1536 × 960 |
| --- | --- | --- | --- | --- |
| Happy Path | [Screenshot](evidence/j1-live-system-trace-fit/happy-path-normal-1920.png) | [Screenshot](evidence/j1-live-system-trace-fit/happy-path-kiosk-1920.png) | [Screenshot](evidence/j1-live-system-trace-fit/happy-path-normal-1536.png) | [Screenshot](evidence/j1-live-system-trace-fit/happy-path-kiosk-1536.png) |
| UAT-04 | [Screenshot](evidence/j1-live-system-trace-fit/uat-04-normal-1920.png) | [Screenshot](evidence/j1-live-system-trace-fit/uat-04-kiosk-1920.png) | [Screenshot](evidence/j1-live-system-trace-fit/uat-04-normal-1536.png) | [Screenshot](evidence/j1-live-system-trace-fit/uat-04-kiosk-1536.png) |

Chrome verified complete Canvas bounds in all eight views, checked the two highlighted branches against Supabase, rendered an unmatched correlation with empty evidence, and observed two 5-second refreshes. [Desktop and runtime evidence](evidence/j1-live-system-trace-fit/verification.json)

### Live summary and motion

Dashboard version 15 adds a footer for successful payments, activation failures, activation attempts, and current plan. The hosted reader cannot read individual callback outcomes, so the footer omits a duplicate-payment verdict.

Grafana 13.4.0 with Canvas 13.4.1 supports native directional dash animation. Its animation toggle is static. The panel binds an animated overlay's color to the recorded pending state and makes it transparent once the state changes. The underlying connectors retain the recorded outcome. [Grafana Canvas](https://grafana.com/docs/grafana/latest/visualizations/panels-visualizations/visualizations/canvas/) · [Canvas animation limitation](https://github.com/grafana/grafana-canvas-panel/issues/101)

Live behavior was verified separately from layout approval. The recording shows the Customer App and Grafana side by side with `Last 30 minutes`, the new correlation selected, and 5-second automatic refresh. Two fresh Basic workspaces in an isolated local Supabase stack exercised the existing sandbox billing and activation paths. Grafana showed directional payment-pending motion and progressed to each recorded outcome without a manual reload. The first applied with one successful payment and one activation attempt. Recovery showed one successful payment, one failure and two attempts, then Pro. Supabase recorded the brief activation-pending state between polls. [Portfolio recording](evidence/j1-live-system-trace-live/live-system-trace-portfolio.mp4) · [Live verification](evidence/j1-live-system-trace-live/live-verification.json) · [Hosted dashboard comparison](evidence/j1-live-system-trace-live/current-dashboard.json)
