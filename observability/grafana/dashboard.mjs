import { pathToFileURL } from "node:url";

export const schema = "approveflow_observability";
const datasource = { type: "postgres", uid: "approveflow-j1-postgres" };
export const workspace = "${workspace:sqlstring}";
export const correlation = "${correlation:sqlstring}";
const ict = (column) => `to_char(${column} at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY HH24:MI:SS')`;

export const selection = `with selected as (
  select correlation_id
  from ${schema}.j1_timeline
  where workspace = ${workspace}
    and $__timeFilter(occurred_at)
    and (lower(trim(${correlation})) in ('', 'latest')
      or correlation_id = substring(lower(trim(${correlation})),
         '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')::uuid)
  order by event_id desc
  limit 1
)`;

export const queries = {
  request: `${selection}
select r.workspace as "Workspace", selected.correlation_id::text as "Correlation ID",
       r.change_request_id::text as "Change request",
       coalesce(r.scr_status, 'QUOTE_ONLY') as "SCR state",
       r.source_plan_id as "Source plan", r.target_plan_id as "Target plan",
       r.current_plan_id as "Current plan", ${ict("r.completed_at")} as "Completed (ICT)"
from selected
left join ${schema}.j1_requests r
  on r.correlation_id = selected.correlation_id and r.workspace = ${workspace}`,
  events: `${selection}
select e.event_id::text as "Event ID", ${ict("e.occurred_at")} as "Time (ICT)",
       e.event_type as "Event", e.previous_state as "Previous state", e.new_state as "New state",
       e.correlation_id::text as "Correlation ID", e.change_request_id::text as "Change request"
from ${schema}.j1_timeline e
join selected using (correlation_id)
where e.workspace = ${workspace}
order by e.event_id`,
  payments: `${selection}
select p.payment_attempt_id::text as "Payment attempt", p.status as "Payment status",
       p.amount as "Amount", p.currency as "Currency", ${ict("p.created_at")} as "Created (ICT)",
       ${ict("p.confirmed_at")} as "Confirmed (ICT)"
from ${schema}.j1_payments p
join selected using (correlation_id)
where p.workspace = ${workspace}
order by p.created_at, p.payment_attempt_id`,
  activations: `${selection}
select a.activation_id::text as "Activation attempt", a.status as "Activation status",
       a.failure_reason_code as "Failure reason", ${ict("a.started_at")} as "Started (ICT)",
       ${ict("a.completed_at")} as "Completed (ICT)"
from ${schema}.j1_activations a
join selected using (correlation_id)
where a.workspace = ${workspace}
order by coalesce(a.started_at, a.completed_at), a.activation_id`,
};

const workspaceQuery = `select workspace as __text, workspace as __value
from ${schema}.j1_workspaces
order by workspace`;

function table(id, title, description, rawSql, gridPos, widths = {}, visibleFields) {
  return {
    id, title, description, type: "table", gridPos, datasource,
    fieldConfig: {
      defaults: { noValue: "—" },
      overrides: Object.entries(widths).map(([name, width]) => ({
        matcher: { id: "byName", options: name },
        properties: [{ id: "custom.width", value: width }],
      })),
    },
    options: { showHeader: true, cellHeight: "sm", enablePagination: false },
    ...(visibleFields && { transformations: [{ id: "filterFieldsByName", options: { include: { names: visibleFields } } }] }),
    targets: [{ refId: "A", datasource, editorMode: "code", format: "table", rawQuery: true, rawSql }],
  };
}

export const dashboard = {
  uid: "approveflow-j1",
  title: "ApproveFlow · Journey 1",
  description: "Committed upgrade events, payments and activation attempts for approved synthetic workspaces.",
  tags: ["approveflow", "journey-1", "local"],
  timezone: "Asia/Ho_Chi_Minh",
  refresh: "5s",
  time: { from: "now-24h", to: "now" },
  timepicker: { refresh_intervals: ["5s", "10s", "30s", "1m", "5m"] },
  schemaVersion: 42,
  editable: false,
  templating: { list: [
    { name: "workspace", label: "UAT workspace", type: "query", datasource,
      query: workspaceQuery, refresh: 1, multi: false, includeAll: false, options: [] },
    { name: "correlation", label: "Correlation ID", type: "textbox", query: "latest",
      current: { text: "latest", value: "latest" }, options: [] },
  ] },
  panels: [
    table(1, "Current request", "Current SCR and plan state. latest selects the latest run in the chosen workspace and time range.",
      queries.request, { x: 0, y: 0, w: 24, h: 4 },
      { "Correlation ID": 310, "Change request": 310, "SCR state": 130, "Current plan": 115, "Completed (ICT)": 175 },
      ["Correlation ID", "Change request", "SCR state", "Current plan", "Completed (ICT)"]),
    table(2, "Transaction timeline", "The selected run's full history, ordered by event ID. Times use ICT in 24-hour format.",
      queries.events, { x: 0, y: 4, w: 24, h: 10 },
      { "Event ID": 85, "Time (ICT)": 172, Event: 224, "Previous state": 190, "New state": 190 },
      ["Event ID", "Time (ICT)", "Event", "Previous state", "New state"]),
    table(3, "Payment attempts", "One row per payment attempt for this request.", queries.payments,
      { x: 0, y: 14, w: 24, h: 5 }, { "Payment attempt": 310 }),
    table(4, "Entitlement activation", "One row per activation attempt. Legacy records may have no start time.",
      queries.activations, { x: 0, y: 19, w: 24, h: 6 }, { "Activation attempt": 310 }),
  ],
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.stdout.write(JSON.stringify(dashboard, null, 2) + "\n");
}
