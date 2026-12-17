import { clients, type ClientId } from "./demo/fixtures";
import { plans, type PlanCode } from "./entitlements/catalogue";

const pages = {
  Home: "/",
  "All content": "/content",
  Approvals: "/approvals",
  Calendar: "/calendar",
  Files: "/files",
  Settings: "/settings",
  "Plans & usage": "/plans",
} as const;

const clientSections = {
  Overview: "",
  "Strategy & plan": "/strategy",
  Campaigns: "/campaigns",
  Projects: "/projects",
  Content: "/content",
} as const;

type WorkspacePage = keyof typeof pages;
export type ClientTab = keyof typeof clientSections;
export type BillingView =
  | { kind: "review"; target: PlanCode }
  | { kind: "status"; request: string }
  | { kind: "recovery" };
export type WorkspaceRoute =
  | { page: Exclude<WorkspacePage, "Plans & usage"> }
  | { page: "Plans & usage"; billing?: BillingView }
  | { page: "Client"; client: ClientId; tab: ClientTab };

export const clientTabs = Object.keys(clientSections) as ClientTab[];
export const homeRoute = { page: "Home" } satisfies WorkspaceRoute;

export function workspacePath(route: WorkspaceRoute) {
  if (route.page === "Plans & usage" && route.billing) {
    if (route.billing.kind === "recovery") return "/plans/recovery";
    if (route.billing.kind === "status")
      return `/plans/status/${route.billing.request}`;
    return `/plans/review/${route.billing.target.replace("TIER_", "").toLowerCase()}`;
  }
  if (route.page !== "Client") return pages[route.page];
  return `/clients/${route.client}${clientSections[route.tab]}`;
}

export function routeFromPath(path: string): WorkspaceRoute | undefined {
  const page = (Object.keys(pages) as WorkspacePage[]).find(
    (name) => pages[name] === path,
  );
  if (page) return { page };
  if (path === "/plans/recovery")
    return { page: "Plans & usage", billing: { kind: "recovery" } };
  const status =
    /^\/plans\/status\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.exec(
      path,
    );
  if (status)
    return {
      page: "Plans & usage",
      billing: { kind: "status", request: status[1] },
    };
  const target = plans.find(
    ({ code }) =>
      path === `/plans/review/${code.replace("TIER_", "").toLowerCase()}`,
  );
  if (target)
    return {
      page: "Plans & usage",
      billing: { kind: "review", target: target.code },
    };

  const match = /^\/clients\/([^/]+)(\/[^/]+)?$/.exec(path);
  if (!match) return;
  const client = clients.find(({ id }) => id === match[1]);
  const tab = clientTabs.find(
    (section) => clientSections[section] === (match[2] ?? ""),
  );
  if (client && tab) return { page: "Client", client: client.id, tab };
}
