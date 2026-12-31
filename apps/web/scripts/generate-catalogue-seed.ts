import { writeFileSync } from "node:fs";
import { plans, type Plan } from "../src/lib/entitlements/catalogue.ts";
type Value = number | string | boolean | null | readonly string[];
type Entitlement = [
  code: string,
  value: Value,
  type: string,
  enforcement: string | null,
  unit: string | null,
];
function entitlements(p: Plan): Entitlement[] {
  return [
    ["QUOTA_GUEST_APPROVERS", p.guests, "NUMBER", "CAP", "guests"],
    ["QUOTA_ACTIVE_PROJECTS", p.projects, "NUMBER", "CAP", "projects"],
    ["QUOTA_STORAGE", p.storageGB, "NUMBER", "CAP", "GB"],
    ["QUOTA_FILE_SIZE", p.fileSize, "TEXT", "CAP", null],
    [
      "QUOTA_AUTOMATION_RUNS",
      p.automationRuns,
      "NUMBER",
      "PERIODIC",
      "runs/month",
    ],
    ["QUOTA_ACTIVE_AUTOMATIONS", p.workflows, "NUMBER", "CAP", "workflows"],
    ["QUOTA_VERSION_HISTORY", p.versionDays, "RETENTION", "RETENTION", "days"],
    ["QUOTA_INTEGRATIONS", p.integrations, "NUMBER", "CAP", "integrations"],
    ["FEAT_BOARD_VIEWS", true, "BOOLEAN", null, null],
    ["FEAT_TIMELINE_GANTT", p.timeline, "BOOLEAN", null, null],
    ["FEAT_AUTOMATION", p.automation, "LEVEL", null, null],
    ["FEAT_APPROVAL_FLOWS", p.approval, "BOOLEAN", null, null],
    ["FEAT_REPORT_DASH", p.reporting, "LEVEL", null, null],
    ["FEAT_API_ACCESS", p.api, "ACCESS_LEVEL", null, null],
    ["FEAT_WEBHOOKS", p.webhooks, "BOOLEAN", null, null],
    ["FEAT_CUSTOM_ROLES", p.customRoles, "BOOLEAN", null, null],
    ["FEAT_AUDIT_LOG", p.auditDays, "RETENTION", null, "days"],
    ["FEAT_DATA_EXPORT", p.exportFormats, "SET", null, null],
    ["FEAT_SLA_SUPPORT", p.supportHours, "DURATION", null, "hours"],
  ];
}
const sqlText = (value: string | null) =>
  value === null ? "NULL" : "'" + value.replaceAll("'", "''") + "'";
const planRows = plans.map(
  (p) =>
    "(" +
    [
      sqlText(p.code),
      sqlText(p.code),
      sqlText(p.name),
      p.rank,
      p.price,
      "'VND'",
      "'ACTIVE'",
    ].join(", ") +
    ")",
);
const entRows = plans.flatMap((p) =>
  entitlements(p).map(
    ([code, value, type, enforcement, unit]) =>
      "(" +
      [
        sqlText(p.code + ":" + code),
        sqlText(p.code),
        sqlText(code),
        sqlText(JSON.stringify(value)) + "::jsonb",
        sqlText(type),
        sqlText(enforcement),
        sqlText(unit),
      ].join(", ") +
      ")",
  ),
);
const sql =
  "-- Generated from apps/web/src/lib/entitlements/catalogue.ts; JSON null = unlimited.\n-- No real account or payment details.\nbegin;\ninsert into public.plan (plan_id, plan_code, plan_name, rank, price_per_active_member, currency, status) values\n" +
  planRows.join(",\n") +
  "\non conflict (plan_id) do update set plan_name=excluded.plan_name, rank=excluded.rank, price_per_active_member=excluded.price_per_active_member, currency=excluded.currency, status=excluded.status;\n\ninsert into public.plan_entitlement (plan_entitlement_id, plan_id, entitlement_code, entitlement_value, value_type, enforcement_type, unit) values\n" +
  entRows.join(",\n") +
  "\non conflict (plan_id,entitlement_code) do update set entitlement_value=excluded.entitlement_value, value_type=excluded.value_type, enforcement_type=excluded.enforcement_type, unit=excluded.unit;\ncommit;\n";
writeFileSync(new URL("../../../supabase/seed.sql", import.meta.url), sql);
console.log("Generated " + entRows.length + " entitlement rows");
