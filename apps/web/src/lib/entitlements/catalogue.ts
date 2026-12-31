// Executable configuration derived from docs/01-business-context/plan-catalogue.md.
// Any business-rule change must be reconciled with that baseline.
export const plans = [
  {
    code: "TIER_STARTER",
    name: "Starter",
    rank: 1,
    price: 39000,
    projects: 10,
    guests: 3,
    storageGB: 5,
    fileSize: "25 MB",
    automationRuns: 200,
    workflows: 3,
    versionDays: 7,
    integrations: 1,
    timeline: false,
    approval: false,
    automation: "Basic",
    reporting: "Basic",
    api: "None",
    webhooks: false,
    customRoles: false,
    auditDays: 7,
    exportFormats: ["CSV"],
    supportHours: 48,
  },
  {
    code: "TIER_BASIC",
    name: "Basic",
    rank: 2,
    price: 79000,
    projects: 50,
    guests: 20,
    storageGB: 50,
    fileSize: "250 MB",
    automationRuns: 2000,
    workflows: 20,
    versionDays: 30,
    integrations: 5,
    timeline: true,
    approval: true,
    automation: "Standard",
    reporting: "Standard",
    api: "Read only",
    webhooks: false,
    customRoles: false,
    auditDays: 30,
    exportFormats: ["CSV", "XLSX"],
    supportHours: 24,
  },
  {
    code: "TIER_PRO",
    name: "Pro",
    rank: 3,
    price: 149000,
    projects: null,
    guests: 100,
    storageGB: 500,
    fileSize: "2 GB",
    automationRuns: 20000,
    workflows: null,
    versionDays: 180,
    integrations: null,
    timeline: true,
    approval: true,
    automation: "Advanced",
    reporting: "Advanced",
    api: "Read and write",
    webhooks: true,
    customRoles: true,
    auditDays: 365,
    exportFormats: ["CSV", "XLSX", "API"],
    supportHours: 8,
  },
] as const;
export type Plan = (typeof plans)[number];
export type PlanCode = Plan["code"];
export type Transition = "UPGRADE" | "DOWNGRADE" | "NO_CHANGE";
export function classifyPlanChange(current: Plan, target: Plan): Transition {
  const delta = target.rank - current.rank;
  return delta > 0 ? "UPGRADE" : delta < 0 ? "DOWNGRADE" : "NO_CHANGE";
}
export function canAddResource(
  used: number,
  increment: number,
  limit: number | null,
): boolean {
  if (
    !Number.isFinite(used) ||
    !Number.isFinite(increment) ||
    used < 0 ||
    increment < 0 ||
    (limit !== null && (!Number.isFinite(limit) || limit < 0))
  )
    return false;
  return limit === null || used + increment <= limit;
}
export const limitLabel = (limit: number | null) =>
  limit === null ? "Unlimited" : limit.toLocaleString("en-US");
export const vnd = (value: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    value,
  );
