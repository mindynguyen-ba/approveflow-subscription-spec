import { dashboard, schema, selection, workspace, correlation } from "./dashboard.mjs";
import { withLiveSystemTrace } from "./live-system-trace.mjs";
import { appendSupportPanels } from "./support-panels.mjs";

export const lokiUid = "approveflow-j1-loki-local";
const loki = { type: "loki", uid: lokiUid };
const colors = { success: "green", pending: "yellow", failure: "red", neutral: "blue" };

const statuses = {
  APPLIED: ["Applied", colors.success],
  ACTIVATION_PENDING: ["Activation pending", colors.pending],
  PAYMENT_PENDING: ["Payment pending", colors.pending],
  PENDING: ["Pending", colors.pending],
  ACTIVATION_FAILED: ["Activation failed", colors.failure],
  PAYMENT_FAILED: ["Payment failed", colors.failure],
  FAILED: ["Failed", colors.failure],
  SUCCESSFUL: ["Successful", colors.success],
  QUOTE_ONLY: ["Quote only", colors.neutral],
};
const values = (entries) => [{ type: "value", options: Object.fromEntries(
  Object.entries(entries).map(([key, [text, color]]) => [key, { text, color }]),
) }];
const thresholds = (base, value, color) => ({
  mode: "absolute", steps: [{ value: null, color: base }, ...(color ? [{ value, color }] : [])],
});
const field = (name, properties, id = "byName") => ({
  matcher: { id, options: name },
  properties: Object.entries(properties).map(([id, value]) => ({ id, value })),
});
const fixed = (color) => ({ mode: "fixed", fixedColor: color });
const cell = { type: "color-text" };

const sql = {
  snapshot: `${selection},
payment as (
  select p.status, p.amount, p.currency
  from ${schema}.j1_payments p join selected using (correlation_id)
  where p.workspace = ${workspace}
  order by p.confirmed_at desc nulls last, p.created_at desc, p.payment_attempt_id desc
), activation as (
  select a.status
  from ${schema}.j1_activations a join selected using (correlation_id)
  where a.workspace = ${workspace}
  order by coalesce(a.started_at, a.completed_at) desc nulls last, a.activation_id desc
  limit 1
)
select r.current_plan_id as "Current plan", coalesce(r.scr_status, 'QUOTE_ONLY') as "SCR status",
  (select count(*)::int from payment where status = 'SUCCESSFUL') as "Successful payments",
  (select status from activation) as "Activation outcome",
  (select to_char(amount, case when amount = trunc(amount) then 'FM999,999,999,999,990'
    else 'FM999,999,999,999,990.00' end) || ' ' || currency
   from payment where status = 'SUCCESSFUL' limit 1) as "Payment amount"
from selected
left join ${schema}.j1_requests r on r.correlation_id = selected.correlation_id and r.workspace = ${workspace}`,
  transitions: `${selection}
select row_number() over (order by e.event_id) || '. ' ||
       coalesce(initcap(replace(e.previous_state, '_', ' ')) || ' → ', '') ||
       initcap(replace(e.new_state, '_', ' ')) as "Transition",
  case when e.new_state in ('PAYMENT_PENDING', 'ACTIVATION_PENDING') then 1 end as "Pending",
  case when e.new_state in ('PAYMENT_FAILED', 'ACTIVATION_FAILED') then 1 end as "Failed",
  case when e.new_state = 'APPLIED' then 1 end as "Applied",
  case when e.new_state not in ('PAYMENT_PENDING', 'ACTIVATION_PENDING', 'PAYMENT_FAILED', 'ACTIVATION_FAILED', 'APPLIED')
    then 1 end as "Other"
from ${schema}.j1_timeline e join selected using (correlation_id)
where e.workspace = ${workspace} and e.new_state is not null
order by e.event_id`,
  recovery: `${selection}
select 'Attempt ' || row_number() over (
         order by coalesce(a.started_at, a.completed_at) nulls last, a.activation_id
       ) || ' · ' || initcap(a.status) as "Attempt",
  case when a.status = 'PENDING' then 1 end as "Pending",
  case when a.status = 'FAILED' then 1 end as "Failed",
  case when a.status = 'APPLIED' then 1 end as "Applied"
from ${schema}.j1_activations a join selected using (correlation_id)
where a.workspace = ${workspace}
order by coalesce(a.started_at, a.completed_at) nulls last, a.activation_id`,
  overview: `select
  (select count(*)::int from ${schema}.j1_requests where $__timeFilter(created_at)) as "Change requests",
  (select count(*)::int from (
    select coalesce(confirmed_at, created_at) as attempt_at from ${schema}.j1_payments where status = 'FAILED'
  ) failed where $__timeFilter(attempt_at)) as "Payment failures",
  (select count(*)::int from (
    select coalesce(completed_at, started_at) as attempt_at from ${schema}.j1_activations where status = 'FAILED'
  ) failed where $__timeFilter(attempt_at)) as "Activation failures",
  (select count(*)::int from ${schema}.j1_requests
    where scr_status in ('PAYMENT_PENDING', 'ACTIVATION_PENDING')) as "Pending now"`,
  volume: `select date_trunc('hour', created_at, 'UTC') as "time", count(*)::int as "Upgrade requests"
from ${schema}.j1_requests where $__timeFilter(created_at)
group by 1 order by 1`,
  index: `with recent as (
  select distinct on (workspace, correlation_id) workspace, correlation_id, occurred_at, event_id
  from ${schema}.j1_timeline where $__timeFilter(occurred_at)
  order by workspace, correlation_id, event_id desc
)
select recent.workspace as "Workspace", recent.correlation_id::text as "Correlation ID",
       coalesce(r.scr_status, 'QUOTE_ONLY') as "SCR status",
       to_char(recent.occurred_at at time zone 'Asia/Ho_Chi_Minh', 'DD/MM HH24:MI') as "Last event (ICT)"
from recent
left join ${schema}.j1_requests r using (workspace, correlation_id)
order by recent.event_id desc limit 30`,
};

const stream = '{service="approveflow-web",environment="local",stream="live"}';
const logFilter = ' | __error__="" | event="billing.http" | correlation_id=~"${log_correlation:raw}"';
const logs = stream + ' | json' + logFilter;
const metrics = stream + ' | json event="event", status="status", correlation_id="correlation_id"' + logFilter;

const grid = (x, y, w, h) => ({ x, y, w, h });
const row = (id, title, y) => ({ id, title, type: "row", collapsed: false, panels: [], gridPos: grid(0, y, 24, 1) });
const target = (datasource, rawSql, format = "table") => ({
  refId: "A", datasource, editorMode: "code", format, rawQuery: true, rawSql,
});
const dashboardSource = { type: "datasource", uid: "-- Dashboard --" };
const sharedQuery = (panelId) => ({
  datasource: dashboardSource, targets: [{ refId: "A", datasource: dashboardSource, panelId }],
});
const statOptions = {
  colorMode: "value", graphMode: "none", justifyMode: "center", orientation: "horizontal",
  textMode: "value", text: { valueSize: 34 },
};
const graphColors = [
  field("Pending", { color: fixed(colors.pending) }),
  field("Failed", { color: fixed(colors.failure) }),
  field("Applied", { color: fixed(colors.success) }),
  field("Other", { color: fixed(colors.neutral) }),
];

export function operationsDashboard({ uid, postgres, workspaceSlug }) {
  const config = structuredClone(dashboard);
  const detailLink = {
    title: "Open transaction timeline",
    url: '/d/' + uid + '?${workspace:queryparam}&${correlation:queryparam}&from=${__from}&to=${__to}&viewPanel=2',
  };
  const traceLink = {
    title: "Investigate this correlation",
    url: '/d/' + uid + '?var-workspace=${__data.fields["Workspace"]}&var-correlation=${__value.raw}&from=${__from}&to=${__to}',
    oneClick: true,
  };

  const pg = (id, type, title, description, gridPos, rawSql, options, fieldConfig, format) => ({
    id, type, title, description, gridPos, datasource: postgres, options, fieldConfig,
    targets: [target(postgres, rawSql, format)],
  });
  const postgresQuery = (rawSql) => ({ datasource: postgres, targets: [target(postgres, rawSql)] });
  const stat = (id, title, description, gridPos, query, display = {}, links = []) => ({
    id, type: "stat", title, description, gridPos, ...query,
    options: { ...statOptions, reduceOptions: { calcs: ["lastNotNull"], fields: `/^${title}$/`, values: false } },
    fieldConfig: { defaults: { noValue: "—", color: { mode: "thresholds" }, thresholds: thresholds(colors.neutral), links, ...display }, overrides: [] },
  });
  const chart = (id, title, description, gridPos, rawSql, xField, legend) => pg(
    id, "barchart", title, description, gridPos, rawSql,
    { xField, orientation: "horizontal", stacking: "normal", showValue: "never", groupWidth: 0.75, barWidth: 0.75,
      legend: { showLegend: legend, displayMode: "list", placement: "bottom", calcs: [] }, tooltip: { mode: "single" } },
    { defaults: { min: 0, max: 1, decimals: 0, custom: { fillOpacity: 85, lineWidth: 0, axisLabel: "Recorded count" } },
      overrides: graphColors },
  );

  const httpStat = (id, title, httpClass, gridPos, color) => ({
    id, type: "stat", title, gridPos, datasource: loki,
    description: "Count of captured local billing responses in this status class and time range.",
    options: { ...statOptions, reduceOptions: { calcs: ["lastNotNull"], fields: "", values: false } },
    fieldConfig: { defaults: { noValue: "—", min: 0, decimals: 0, color: fixed(color) }, overrides: [] },
    targets: [{ refId: "A", datasource: loki, editorMode: "code", queryType: "instant",
      expr: `sum(count_over_time(${metrics} | status=~"${httpClass}[0-9]{2}" [$__auto]))` }],
  });

  config.uid = uid;
  config.title = "ApproveFlow · Subscription Operations";
  config.description = "Journey 1 · US-03. Hosted Supabase subscription activity and local runtime billing logs.";
  config.tags = ["approveflow", "journey-1", "hosted-demo", "operations"];
  config.time = { from: "now-24h", to: "now" };

  const [workspaceVariable, correlationVariable] = config.templating.list;
  workspaceVariable.datasource = postgres;
  workspaceVariable.label = "Trace workspace";
  workspaceVariable.current = { text: workspaceSlug, value: workspaceSlug };
  correlationVariable.description = "Use latest or paste a UUID. Pick a correlation in Recent transactions to open its trace.";
  config.templating.list.push({
    name: "log_correlation", type: "query", datasource: postgres, hide: 2, skipUrlSync: true, refresh: 1,
    query: `select case
      when lower(trim(${correlation})) in ('', 'latest') then '.*'
      when lower(trim(${correlation})) ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then lower(trim(${correlation}))
      else 'a^' end as __value`,
    current: { text: ".*", value: ".*" },
  });

  const investigation = config.panels.map((panel, index) => ({
    ...panel, datasource: postgres, targets: panel.targets.map((query) => ({ ...query, datasource: postgres })),
    gridPos: { ...panel.gridPos, y: [37, 41, 51, 56][index] },
  }));
  const snapshot = sharedQuery(10);
  const overview = sharedQuery(20);

  config.panels = [
    row(101, "Selected transaction · Supabase Cloud", 0),
    stat(10, "Current plan", "Current workspace plan from the selected SCR's linked subscription.", grid(0, 1, 4, 4), postgresQuery(sql.snapshot),
      { mappings: values({ TIER_BASIC: ["Basic", colors.neutral], TIER_PRO: ["Pro", colors.neutral] }) }),
    stat(13, "SCR status", "Current status of the selected subscription change request.", grid(4, 1, 5, 4), snapshot,
      { mappings: values(statuses) }, [detailLink]),
    stat(14, "Successful payments", "Stored successful attempts for the selected correlation.", grid(9, 1, 5, 4), snapshot,
      { thresholds: thresholds(colors.neutral, 1, colors.success), decimals: 0 }),
    stat(15, "Activation outcome", "Latest stored entitlement attempt for the selected correlation.", grid(14, 1, 5, 4), snapshot,
      { mappings: values(statuses) }),
    stat(16, "Payment amount", "Latest successful payment amount in its stored currency.", grid(19, 1, 5, 4), snapshot),
    chart(11, "Recorded SCR transitions", "One bar per committed event with a new SCR state, ordered by event ID. Quote-only activity appears in Investigation.",
      grid(0, 5, 14, 9), sql.transitions, "Transition", true),
    chart(12, "Activation recovery", "One bar per stored entitlement attempt. A red attempt followed by green shows recovery on the same request.",
      grid(14, 5, 10, 9), sql.recovery, "Attempt", true),
    row(102, "Operations overview · all approved workspaces", 14),
    stat(20, "Change requests", "Upgrade SCRs created in the selected range.", grid(0, 15, 6, 4), postgresQuery(sql.overview)),
    stat(23, "Payment failures", "Failed attempts by recorded confirmation time. Legacy rows can use attempt creation time.", grid(6, 15, 6, 4), overview,
      { thresholds: thresholds(colors.neutral, 1, colors.failure) }),
    stat(24, "Activation failures", "Failed attempts by recorded completion time. Legacy rows can use attempt start time.",
      grid(12, 15, 6, 4), overview, { thresholds: thresholds(colors.neutral, 1, colors.failure) }),
    stat(25, "Pending now", "All approved SCRs currently awaiting payment or activation.", grid(18, 15, 6, 4), overview,
      { thresholds: thresholds(colors.neutral, 1, colors.pending) }),
    pg(21, "timeseries", "Transaction volume", "Stored upgrade SCRs created per hour. Counts successful, pending and failed requests once per SCR.",
      grid(0, 19, 8, 8), sql.volume, { legend: { showLegend: false }, tooltip: { mode: "single" } },
      { defaults: { color: fixed(colors.neutral), min: 0, decimals: 0,
        custom: { drawStyle: "bars", fillOpacity: 75, lineWidth: 1, showPoints: "never", axisLabel: "Requests / hour" } }, overrides: [] }, "time_series"),
    pg(22, "table", "Recent transactions", "Click a correlation ID to filter the selected transaction and Investigation panels.",
      grid(8, 19, 16, 8), sql.index, { showHeader: true, cellHeight: "sm", enablePagination: true },
      { defaults: { noValue: "—" }, overrides: [
        field("Correlation ID", { links: [traceLink], "custom.width": 306 }),
        field("SCR status", { mappings: values(statuses), "custom.cellOptions": cell, "custom.width": 115 }),
        field("Last event (ICT)", { "custom.width": 126 }),
      ] }),
    row(103, "Technical monitoring · local billing runtime", 27),
    httpStat(30, "HTTP 2xx", "[2]", grid(0, 28, 4, 4), colors.success),
    httpStat(32, "HTTP 4xx", "[4]", grid(4, 28, 4, 4), colors.pending),
    httpStat(33, "HTTP 5xx", "[5]", grid(0, 32, 4, 4), colors.failure),
    httpStat(34, "HTTP 1xx / 3xx", "[13]", grid(4, 32, 4, 4), colors.neutral),
    {
      id: 31, title: "Billing logs", type: "logs", datasource: loki,
      description: "Live Alloy spool only. Use log details for request ID, correlation ID, operation and recorded HTTP status.",
      gridPos: grid(8, 28, 16, 8),
      options: { showTime: true, showLabels: false, showCommonLabels: false, enableLogDetails: true,
        wrapLogMessage: true, sortOrder: "Descending", dedupStrategy: "none" },
      targets: [{ refId: "A", datasource: loki, editorMode: "code", queryType: "range", maxLines: 100,
        expr: `${logs} | line_format "{{.operation}} · HTTP {{.status}}{{if .error_code}} · {{.error_code}}{{end}} · {{.request_id}}"` }],
    },
    row(104, "Investigation · original transaction records", 36),
    ...investigation,
  ];
  return withLiveSystemTrace(appendSupportPanels(config), postgres);
}
