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
       case when selected.correlation_id is not null then paid end as "Successful payment total",
       case when selected.correlation_id is not null then failed end as "Activation failure total",
       case when selected.correlation_id is not null then total end as "Activation attempt total",
       case request.current_plan_id when 'TIER_BASIC' then 'Basic' when 'TIER_PRO' then 'Pro'
            else request.current_plan_id end as "Current subscription plan",
       case when selected.correlation_id is null then null
            when request.scr_status = 'PAYMENT_PENDING' then 'PAYMENT_PENDING'
            when verifications > 0 then 'VERIFIED'
            when request.scr_status = 'PAYMENT_FAILED' then 'PAYMENT_FAILED'
            else 'UNRECORDED' end as "Payment phase",
       case when selected.correlation_id is null then null
            when failed > 0 then 'ACTIVATION_FAILED'
            when request.scr_status = 'ACTIVATION_PENDING' and pending > 0 then 'ACTIVATION_PENDING'
            when applied > 0 then 'APPLIED'
            else 'UNRECORDED' end as "Activation phase",
       case when request.scr_status = 'PAYMENT_PENDING' then 1 else 0 end as "Payment motion",
       case when request.scr_status = 'ACTIVATION_PENDING' and pending > 0 then 1 else 0 end as "Activation motion",
       to_char(latest_event.occurred_at at time zone 'Asia/Ho_Chi_Minh', 'DD Mon YYYY HH24:MI:SS') || ' ICT' as "Latest event time"
from event_counts cross join payment_counts cross join activation_counts
left join selected on true
left join ${schema}.j1_requests request on request.correlation_id = selected.correlation_id and request.workspace = ${workspace}
left join latest_failure on true
left join latest_event on true`;

const palette = {
  backdrop: "#faf7f0", paper: "#fffcf8", line: "#d9d0c4",
  text: "#252724", muted: "#635e56", idle: "#65706f", inactive: "#a49e95", route: "#81796d",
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
  { id: "confirm", lane: 0, y: 153, title: "Confirm upgrade", detail: "Choose Basic → Pro" },
  { id: "send", lane: 1, y: 182, title: "Send command", detail: "Submit the upgrade" },
  { id: "request", lane: 2, y: 211, title: "Create SCR", count: "Confirmations", zero: "No confirmation",
    singular: "1 confirmation", unit: "confirmations", color: palette.blue, detailField: "Quote evidence" },
  { id: "verify", lane: 3, y: 240, title: "Verify payment", count: "Verified payments", zero: "No verification recorded",
    singular: "1 verification", unit: "verifications", color: palette.green, phase: "Payment phase", detailField: "Payment evidence" },
  { id: "activation", lane: 3, y: 342, height: 91, title: "Activation outcome", count: "Failed attempts",
    zero: "No failure recorded", singular: "1 failed attempt", unit: "failed attempts", color: palette.red,
    phase: "Activation phase", detailField: "Failure evidence", extraField: "Pending evidence" },
  { id: "retry-request", lane: 0, y: 406, title: "Request retry", detail: "Use the same SCR" },
  { id: "retry", lane: 2, y: 462, title: "Retry activation", count: "Retry attempts", zero: "No retry recorded",
    singular: "1 retry after failure", unit: "retries after failure", color: palette.violet, detailField: "Retry evidence" },
  { id: "applied", lane: 4, y: 462, title: "Apply entitlements", count: "Applied attempts", zero: "No applied outcome",
    singular: "1 applied attempt", unit: "applied attempts", color: palette.green, detailField: "Plan evidence" },
];

const width = 1088;
const height = 612;
const placement = (left, top, width, height) => ({ left, top, width, height, rotation: 0 });
const constraint = { horizontal: "left", vertical: "top" };
const fixed = (value) => ({ fixed: value });
const field = (name) => ({ mode: "field", field: name, fixed: "—" });
const colorField = (name) => ({ mode: "field", field: name, fixed: palette.inactive });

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

const directRoute = "First activation route";
const appliedAfterRetryRoute = "Applied after retry route";
const left = { x: -1, y: 0 };
const right = { x: 1, y: 0 };
const top = { x: 0, y: 1 };
const bottom = { x: 0, y: -1 };
const horizontalElbow = (x) => [{ x, y: 0 }, { x, y: 1 }];
const verticalElbow = (y) => [{ x: 0, y }, { x: 1, y }];

function arrow(targetName, { source = right, target = left, vertices, evidenceField, motionField } = {}) {
  return {
    targetName, source, target, path: "straight",
    direction: { mode: "fixed", fixed: "forward" },
    lineStyle: { style: evidenceField || motionField ? "dashed" : "dotted", animate: Boolean(motionField) },
    color: motionField ? { ...colorField(motionField), fixed: "transparent" }
      : evidenceField ? colorField(evidenceField) : fixed(palette.route),
    size: { fixed: motionField ? 2.8 : evidenceField ? 2.5 : 1.4, min: 1, max: 10 },
    ...(vertices && { vertices, radius: { fixed: 5, min: 0, max: 200 } }),
  };
}

const connections = {
  confirm: [arrow("send", { vertices: horizontalElbow(0.5) })],
  send: [arrow("request", { vertices: horizontalElbow(0.5) })],
  request: [arrow("verify", { vertices: horizontalElbow(0.5), evidenceField: "Verified payments" }),
    arrow("verify", { vertices: horizontalElbow(0.5), motionField: "Payment motion" })],
  verify: [arrow("activation", { source: bottom, target: top, evidenceField: "Verified payments" }),
    arrow("activation", { source: bottom, target: top, motionField: "Activation motion" })],
  activation: [
    arrow("retry", { source: bottom, target: top, vertices: verticalElbow(0.5), evidenceField: "Failed attempts" }),
    arrow("applied", { target: top, vertices: [{ x: 1, y: 0 }], evidenceField: directRoute }),
  ],
  "retry-request": [arrow("retry", { vertices: horizontalElbow(0.5) })],
  retry: [arrow("applied", { evidenceField: appliedAfterRetryRoute })],
};

const laneX = (index) => 24 + 210 * index;

function drawCard({ id, lane, y, title, detail, count, phase, detailField, extraField, height = count ? 76 : 61 }) {
  const x = laneX(lane) + 11;
  const valueField = phase ?? count;
  const color = valueField ? colorField(valueField) : lanes[lane].ink;
  const card = rectangle(id, placement(x, y, 176, height), palette.paper, color, 9, 1.4);
  if (connections[id]) card.connections = connections[id];
  return [
    card,
    text(`${id} source`, placement(x + 9, y + 4, 157, 15), count ? "RECORDED" : "EXPECTED ACTION", 10, color),
    text(`${id} title`, placement(x + 9, y + 19, 157, 21), title, 16, palette.text),
    text(`${id} value`, placement(x + 9, y + 40, 157, 17), valueField ? field(valueField) : detail, 13, color),
    ...(detailField ? [text(`${id} detail`, placement(x + 9, y + 58, 157, 14), field(detailField), 11, palette.muted)] : []),
    ...(extraField ? [text(`${id} context`, placement(x + 9, y + 72, 157, 14), field(extraField), 10.5, palette.muted)] : []),
  ];
}

function canvasElements() {
  const items = [
    rectangle("16:9 frame", placement(0, 0, width, height), palette.backdrop),
    text("BA reference", placement(24, 8, 500, 17), "APPROVEFLOW  /  US-03  /  LIVE SYSTEM TRACE", 11, palette.muted),
    text("Journey", placement(24, 25, 650, 43), "Basic → Pro", 32, palette.text),
    text("Correlation label", placement(24, 69, 94, 18), "Correlation ID", 12, palette.muted),
    text("Selected correlation", placement(118, 69, 468, 18), field("Trace correlation"), 12, palette.text),
    text("Expected legend", placement(24, 91, 142, 18), "···→  Expected UI", 11.5, palette.muted),
    text("Inferred legend", placement(160, 91, 146, 18), "– –→  Inferred path", 11.5, palette.muted),
    text("Evidence legend", placement(302, 91, 267, 18), "●  Color follows recorded evidence", 11.5, palette.green),
    rectangle("Current state card", placement(851, 25, 211, 62), palette.paper, palette.line, 9),
    text("Current state label", placement(862, 30, 189, 17), "CURRENT SCR STATE", 10.5, palette.muted, "center"),
    text("Current state", placement(856, 47, 201, 33), field("Trace SCR status"), 18, colorField("Trace SCR status"), "center"),
    text("Latest event label", placement(563, 71, 97, 17), "Last event", 10.5, palette.muted, "right"),
    text("Latest event", placement(668, 71, 162, 17), field("Latest event time"), 10.5, palette.text, "right"),
  ];

  lanes.forEach(({ label, fill, ink }, index) => {
    const x = laneX(index);
    items.push(
      rectangle(`${label} lane`, placement(x, 119, 198, 425), fill, palette.line, 12),
      text(`${label} heading`, placement(x + 8, 123, 182, 25), label, 15, ink, "center"),
    );
  });

  items.push(
    ...cards.flatMap(drawCard),
    text("Failure branch", placement(474, 419, 160, 18), "If activation fails", 12, colorField("Failed attempts")),
    text("Success branch", placement(876, 363, 178, 18), "If first activation succeeds", 12, palette.muted, "center"),
    text("Recovery condition", placement(247, 510, 177, 18), "Keep the verified payment", 11, palette.muted),
    rectangle("Transaction summary footer", placement(24, 551, 1038, 52), palette.paper, palette.line, 9),
    text("Footer title", placement(36, 559, 121, 34), "TRANSACTION SUMMARY", 10.5, palette.muted),
  );

  const totals = [
    ["Successful payments", "Successful payment total"],
    ["Activation failures", "Activation failure total"],
    ["Activation attempts", "Activation attempt total"],
    ["Current plan", "Current subscription plan"],
  ];
  totals.forEach(([label, value], index) => {
    const x = 166 + index * 219;
    items.push(
      text(`Summary ${label} label`, placement(x, 555, 198, 17), label, 11, palette.muted, "center"),
      text(`Summary ${label} value`, placement(x, 572, 198, 26), field(value), 19, palette.text, "center"),
    );
  });

  return items.map((element) => {
    const box = element.placement;
    return {
      ...element,
      constraint: { horizontal: "center", vertical: "center" },
      placement: { ...box, left: (width - box.width) / 2 - box.left, top: (height - box.height) / 2 - box.top },
    };
  });
}

function routeCalculation(alias, left, operator, right) {
  return {
    id: "calculateField",
    options: { alias, mode: "binary", timeSeries: false,
      binary: { left: { matcher: { id: "byName", options: left } }, operator,
        right: { matcher: { id: "byName", options: right } } } },
  };
}

function positiveColor(color, base = palette.inactive) {
  return { mode: "absolute", steps: [{ value: null, color: base }, { value: 1, color }] };
}

function mappedText(name, entries) {
  return { matcher: { id: "byName", options: name },
    properties: [{ id: "mappings", value: [{ type: "value", options: Object.fromEntries(
      Object.entries(entries).map(([key, [text, color]]) => [key, { text, color }]),
    ) }] }] };
}

function liveSystemTrace(datasource, gridPos) {
  const overrides = cards.filter(({ count }) => count).map(({ count, color, zero, singular, unit }) => ({
    matcher: { id: "byName", options: count },
    properties: [
      { id: "thresholds", value: positiveColor(color, palette.idle) },
      { id: "mappings", value: [{ type: "value", options: {
        0: { text: zero, color: palette.idle },
        1: { text: singular, color },
      } }] },
      { id: "unit", value: `suffix: ${unit}` },
    ],
  }));
  overrides.push(
    ...[directRoute, appliedAfterRetryRoute].map((route) => ({
      matcher: { id: "byName", options: route },
      properties: [{ id: "thresholds", value: positiveColor(palette.green) }],
    })),
    ...["Payment motion", "Activation motion"].map((motion) => ({
      matcher: { id: "byName", options: motion },
      properties: [{ id: "thresholds", value: positiveColor(palette.yellow, "transparent") }],
    })),
    mappedText("Trace SCR status", statusMappings),
    mappedText("Payment phase", {
      PAYMENT_PENDING: ["Awaiting payment", palette.yellow], PAYMENT_FAILED: ["Payment failed", palette.red],
      VERIFIED: ["Payment verified", palette.green], UNRECORDED: ["No verification recorded", palette.idle],
    }),
    mappedText("Activation phase", {
      ACTIVATION_PENDING: ["Activation pending", palette.yellow], ACTIVATION_FAILED: ["Failure recorded", palette.red],
      APPLIED: ["First attempt applied", palette.green], UNRECORDED: ["No activation recorded", palette.idle],
    }),
    { matcher: { id: "byName", options: "Failure evidence" },
      properties: [{ id: "mappings", value: [{ type: "value", options: { "No failed outcome": { text: " " } } }] }] },
    { matcher: { id: "byName", options: "Pending evidence" },
      properties: [{ id: "mappings", value: [{ type: "regex", options: {
        pattern: "^Pending activation attempts · (\\d+)$", result: { text: "Pending · $1" },
      } }] }] },
  );

  return {
    id: liveSystemTraceId, title: "Live System Trace", type: "canvas", datasource, gridPos,
    description: "Dotted links show expected UI actions. Dashed links infer the workflow from recorded Supabase evidence. Retry counts cover new attempts on the same SCR after a recorded failure. Pending resumes use the same attempt.",
    targets: [{ refId: "A", datasource, editorMode: "code", format: "table", rawQuery: true, rawSql: traceQuery }],
    // A single APPLIED attempt is allowed per SCR. These fields only color the inferred connectors.
    transformations: [
      routeCalculation(directRoute, "Applied attempts", "-", "Failed attempts"),
      routeCalculation(appliedAfterRetryRoute, "Applied attempts", "*", "Retry attempts"),
    ],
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
