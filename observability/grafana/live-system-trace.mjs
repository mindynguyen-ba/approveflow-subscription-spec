import { schema, selection, workspace } from "./dashboard.mjs";

export const liveSystemTraceId = 17;

const traceQuery = `${selection},
events as (
  select event_id, event_type, occurred_at
  from ${schema}.j1_timeline join selected using (correlation_id)
  where workspace = ${workspace}
), attempts as (
  select activation_id, change_request_id, status, started_at, completed_at, failure_reason_code
  from ${schema}.j1_activations join selected using (correlation_id)
  where workspace = ${workspace}
), event_counts as (
  select count(*) filter (where event_type = 'UPGRADE_QUOTE_CREATED')::int as quotes,
         count(*) filter (where event_type = 'UPGRADE_CONFIRMED')::int as confirmations,
         count(*) filter (where event_type = 'PAYMENT_VERIFIED')::int as verifications
  from events
), payment_counts as (
  select count(*) filter (where status = 'SUCCESSFUL')::int as paid
  from ${schema}.j1_payments join selected using (correlation_id)
  where workspace = ${workspace}
), activation_counts as (
  select count(*)::int as total,
         count(*) filter (where status = 'PENDING')::int as pending,
         count(*) filter (where status = 'FAILED')::int as failed,
         count(*) filter (where status = 'APPLIED')::int as applied,
         count(*) filter (where exists (
           select 1 from attempts prior
           where prior.change_request_id = attempt.change_request_id
             and prior.activation_id <> attempt.activation_id
             and prior.status = 'FAILED' and prior.completed_at <= attempt.started_at
         ))::int as retries
  from attempts attempt
), latest_failure as (
  select failure_reason_code from attempts where status = 'FAILED'
  order by completed_at desc nulls last, activation_id desc limit 1
), latest_event as (
  select occurred_at from events order by event_id desc limit 1
)
select coalesce(selected.correlation_id::text, 'No matching correlation in this range') as "Trace correlation",
       case when selected.correlation_id is null then 'NO_TRACE'
            else coalesce(request.scr_status, 'QUOTE_ONLY') end as "Trace SCR status",
       case when selected.correlation_id is not null then confirmations end as "Confirmations",
       case when selected.correlation_id is not null then 'Quote events · ' || quotes end as "Quote evidence",
       case when selected.correlation_id is not null then verifications end as "Verified payments",
       case when selected.correlation_id is not null then 'Successful payments · ' || paid end as "Payment evidence",
       case when selected.correlation_id is not null then failed end as "Failed attempts",
       case when selected.correlation_id is not null then coalesce(failure_reason_code, 'No failed outcome') end as "Failure evidence",
       case when selected.correlation_id is not null then retries end as "Retry attempts",
       case when selected.correlation_id is not null then 'Total activation attempts · ' || total end as "Retry evidence",
       case when selected.correlation_id is not null then applied end as "Applied attempts",
       case request.current_plan_id when 'TIER_BASIC' then 'Workspace plan · Basic'
            when 'TIER_PRO' then 'Workspace plan · Pro'
            else request.current_plan_id end as "Plan evidence",
       case when selected.correlation_id is not null then 'Pending activation attempts · ' || pending end as "Pending evidence",
       to_char(latest_event.occurred_at at time zone 'Asia/Ho_Chi_Minh', 'DD Mon YYYY HH24:MI:SS') || ' ICT' as "Latest event time"
from event_counts cross join payment_counts cross join activation_counts
left join selected on true
left join ${schema}.j1_requests request on request.correlation_id = selected.correlation_id and request.workspace = ${workspace}
left join latest_failure on true
left join latest_event on true`;

const palette = {
  backdrop: "#faf7f0", paper: "#fffcf8", line: "#d9d0c4",
  text: "#252724", muted: "#635e56", idle: "#65706f", route: "#77746d",
  blue: "#2d5e90", green: "#176a51", yellow: "#8a5319", red: "#a7373c", violet: "#644798",
};

const statusMappings = {
  NO_TRACE: ["No matching trace", palette.idle],
  QUOTE_ONLY: ["Quote only", palette.blue],
  PAYMENT_PENDING: ["Payment pending", palette.yellow],
  PAYMENT_FAILED: ["Payment failed", palette.red],
  ACTIVATION_PENDING: ["Activation pending", palette.yellow],
  ACTIVATION_FAILED: ["Activation failed", palette.red],
  APPLIED: ["APPLIED", palette.green],
  CANCELLED: ["Cancelled", palette.idle],
  EXECUTION_FAILED: ["Execution failed", palette.red],
};

const lanes = [
  { label: "User", fill: "#eee5f8", ink: palette.violet },
  { label: "Frontend", fill: "#e3edf9", ink: palette.blue },
  { label: "Backend", fill: "#faead4", ink: palette.yellow },
  { label: "Billing & Entitlement", fill: "#e0f0e6", ink: palette.green },
  { label: "Database", fill: "#eee8e0", ink: "#625345" },
];

const cards = [
  { id: "confirm", lane: 0, y: 218, title: "Confirm upgrade", detail: "Choose Basic → Pro" },
  { id: "send", lane: 1, y: 265, title: "Send command", detail: "Submit the upgrade" },
  { id: "request", lane: 2, y: 312, title: "Create SCR", count: "Confirmations", zero: "No confirmation recorded",
    singular: "1 confirmation", unit: "confirmations", color: palette.blue, detailField: "Quote evidence" },
  { id: "verify", lane: 3, y: 359, title: "Verify payment", count: "Verified payments", zero: "No verification recorded",
    singular: "1 verification", unit: "verifications", color: palette.green, detailField: "Payment evidence" },
  { id: "activation", lane: 3, y: 488, height: 112, title: "Check activation", count: "Failed attempts",
    zero: "No failure recorded", singular: "1 failed attempt", unit: "failed attempts", color: palette.red,
    detailField: "Failure evidence", extraField: "Pending evidence" },
  { id: "retry-request", lane: 0, y: 556, title: "Request retry", detail: "Use the same SCR" },
  { id: "retry", lane: 2, y: 638, title: "Retry activation", count: "Retry attempts", zero: "No retry recorded",
    singular: "1 retry after failure", unit: "retries after failure", color: palette.violet, detailField: "Retry evidence" },
  { id: "applied", lane: 4, y: 638, title: "Apply entitlements", count: "Applied attempts", zero: "No applied outcome",
    singular: "1 applied attempt", unit: "applied attempts", color: palette.green, detailField: "Plan evidence" },
];

const width = 1440;
const height = 810;
const placement = (left, top, width, height) => ({ left, top, width, height, rotation: 0 });
const constraint = { horizontal: "left", vertical: "top" };
const fixed = (value) => ({ fixed: value });
const field = (name) => ({ mode: "field", field: name, fixed: "—" });

function dimension(value) {
  return typeof value === "string" ? fixed(value) : value;
}

function rectangle(name, box, fill, stroke, radius = 0, borderWidth = 1) {
  return {
    name, type: "rectangle", placement: box, constraint,
    background: { color: fixed(fill) },
    ...(stroke && { border: { color: dimension(stroke), width: borderWidth, radius } }),
  };
}

function text(name, box, value, size, color, align = "left") {
  return {
    name, type: "text", placement: box, constraint,
    config: { text: dimension(value), size, color: dimension(color), align, valign: "middle" },
  };
}

const left = { x: -1, y: 0 };
const right = { x: 1, y: 0 };
const top = { x: 0, y: 1 };
const bottom = { x: 0, y: -1 };

function arrow(targetName, { source = right, target = left, bend, color = palette.route } = {}) {
  return {
    targetName, source, target, path: "straight",
    direction: { mode: "fixed", fixed: "forward" }, lineStyle: { style: "dashed", animate: false },
    color: dimension(color), size: { fixed: 2.2, min: 1, max: 10 },
    ...(bend !== undefined && {
      vertices: bend === 1 ? [{ x: 1, y: 0 }] : [{ x: bend, y: 0 }, { x: bend, y: 1 }],
      radius: { fixed: 8, min: 0, max: 200 },
    }),
  };
}

const connections = {
  confirm: [arrow("send", { bend: 0.5 })],
  send: [arrow("request", { bend: 0.5 })],
  request: [arrow("verify", { bend: 0.5 })],
  verify: [arrow("activation", { source: bottom, target: top })],
  activation: [
    arrow("retry-request", { source: left, target: { x: 1, y: 0.33 }, bend: 0.96, color: field("Failed attempts") }),
    arrow("applied", { target: top, bend: 1 }),
  ],
  "retry-request": [arrow("retry", { source: { x: 1, y: -0.44 }, bend: 0.5, color: field("Retry attempts") })],
  retry: [arrow("applied", { color: field("Retry attempts") })],
};

const laneX = (index) => 36 + 277 * index;

function drawCard({ id, lane, y, title, detail, count, detailField, extraField, height = 94 }) {
  const x = laneX(lane) + 16;
  const color = count ? field(count) : lanes[lane].ink;
  const card = rectangle(id, placement(x, y, 227, height), palette.paper, color, 12, 1.6);
  if (connections[id]) card.connections = connections[id];
  return [
    card,
    text(`${id} source`, placement(x + 14, y + 7, 202, 18), count ? "RECORDED" : "EXPECTED ACTION", 11, color),
    text(`${id} title`, placement(x + 14, y + 25, 202, 26), title, 21, palette.text),
    text(`${id} value`, placement(x + 14, y + 52, 202, 21), count ? field(count) : detail, 15, color),
    ...(detailField ? [text(`${id} detail`, placement(x + 14, y + 72, 202, 16), field(detailField), 12, palette.muted)] : []),
    ...(extraField ? [text(`${id} context`, placement(x + 14, y + 89, 202, 16), field(extraField), 12, palette.muted)] : []),
  ];
}

function canvasElements() {
  const items = [
    rectangle("16:9 frame", placement(0, 0, width, height), palette.backdrop),
    text("BA reference", placement(36, 15, 600, 24), "APPROVEFLOW  /  US-03  /  LIVE SYSTEM TRACE", 13, palette.muted),
    text("Journey", placement(36, 39, 835, 58), "Basic → Pro", 49, palette.text),
    text("Correlation label", placement(36, 99, 109, 22), "Correlation ID", 13, palette.muted),
    text("Selected correlation", placement(145, 99, 466, 22), field("Trace correlation"), 14, palette.text),
    text("Expected legend", placement(36, 126, 235, 21), "– – →   Expected handoff", 14, palette.muted),
    text("Evidence legend", placement(239, 126, 346, 21), "●   Recorded in Supabase", 14, palette.green),
    rectangle("Current state card", placement(1131, 33, 273, 83), palette.paper, palette.line, 13),
    text("Current state label", placement(1148, 42, 239, 20), "CURRENT SCR STATE", 12, palette.muted, "center"),
    text("Current state", placement(1142, 62, 251, 43), field("Trace SCR status"), 24, field("Trace SCR status"), "center"),
  ];

  lanes.forEach(({ label, fill, ink }, index) => {
    const x = laneX(index);
    items.push(
      rectangle(`${label} lane`, placement(x, 162, 260, 589), fill, palette.line, 16),
      text(`${label} heading`, placement(x + 16, 173, 228, 34), label, 20, ink, "center"),
    );
  });

  items.push(
    ...cards.flatMap(drawCard),
    text("Failure branch", placement(594, 501, 239, 24), "If activation fails", 14, field("Failed attempts")),
    text("Success branch", placement(1161, 508, 226, 22), "If first activation succeeds", 14, palette.muted, "center"),
    text("Retry condition", placement(329, 707, 244, 22), "Recovery retains verified payment", 12, palette.muted),
    text("Latest event label", placement(960, 769, 180, 22), "Last committed event", 13, palette.muted, "right"),
    text("Latest event", placement(1150, 769, 254, 22), field("Latest event time"), 14, palette.text, "right"),
  );

  return items.map((element) => {
    const box = element.placement;
    return {
      ...element,
      constraint: { horizontal: "center", vertical: "center" },
      placement: { ...box, left: (width - box.width) / 2 - box.left, top: (height - box.height) / 2 - box.top },
    };
  });
}

function liveSystemTrace(datasource, gridPos) {
  const overrides = cards.filter(({ count }) => count).map(({ count, color, zero, singular, unit }) => ({
    matcher: { id: "byName", options: count },
    properties: [
      { id: "thresholds", value: { mode: "absolute", steps: [{ value: null, color: palette.idle }, { value: 1, color }] } },
      { id: "mappings", value: [{ type: "value", options: {
        0: { text: zero, color: palette.idle },
        1: { text: singular, color },
      } }] },
      { id: "unit", value: `suffix: ${unit}` },
    ],
  }));
  overrides.push(
    { matcher: { id: "byName", options: "Trace SCR status" },
      properties: [{ id: "mappings", value: [{ type: "value", options: Object.fromEntries(
        Object.entries(statusMappings).map(([key, [text, color]]) => [key, { text, color }]),
      ) }] }] },
    { matcher: { id: "byName", options: "Failure evidence" },
      properties: [{ id: "mappings", value: [{ type: "value", options: { "No failed outcome": { text: " " } } }] }] },
  );

  return {
    id: liveSystemTraceId, title: "Live System Trace", type: "canvas", datasource, gridPos,
    description: "Dashed arrows model BA handoffs. Recorded values inside cards come from the selected Supabase trace. Retry counts cover new attempts started after a recorded failed attempt on the same SCR. Pending resumes use the same attempt.",
    targets: [{ refId: "A", datasource, editorMode: "code", format: "table", rawQuery: true, rawSql: traceQuery }],
    fieldConfig: { defaults: { noValue: "—", decimals: 0, color: { mode: "thresholds" } }, overrides },
    options: {
      inlineEditing: false, panZoom: true, zoomToContent: true, infinitePan: false,
      root: { name: "Trace frame", type: "frame", placement: placement(0, 0, width, height), constraint,
        elements: canvasElements() },
    },
  };
}

export function withLiveSystemTrace(dashboard, datasource) {
  const existing = dashboard.panels.find(({ id }) => id === liveSystemTraceId);
  if (existing) {
    if (existing.type !== "canvas" || existing.title !== "Live System Trace") {
      throw new Error("The Live System Trace panel ID is already in use.");
    }
    return { ...dashboard, panels: dashboard.panels.map((panel) =>
      panel.id === liveSystemTraceId ? liveSystemTrace(datasource, panel.gridPos) : panel) };
  }
  const position = { x: 0, y: 5, w: 24, h: 22 };
  const preceding = dashboard.panels.filter((panel) => panel.gridPos.y < position.y);
  const following = dashboard.panels.filter((panel) => panel.gridPos.y >= position.y);
  return { ...dashboard, panels: [
    ...preceding,
    liveSystemTrace(datasource, position),
    ...following.map((panel) => ({
      ...panel, gridPos: { ...panel.gridPos, y: panel.gridPos.y + position.h },
    })),
  ] };
}
