import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import type { SubscriptionContext } from "../src/lib/billing-types";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://localhost",
});
Object.defineProperties(globalThis, {
  window: { value: dom.window, configurable: true },
  document: { value: dom.window.document, configurable: true },
  navigator: { value: dom.window.navigator, configurable: true },
  HTMLElement: { value: dom.window.HTMLElement, configurable: true },
  Node: { value: dom.window.Node, configurable: true },
  FormData: { value: dom.window.FormData, configurable: true },
  IS_REACT_ACT_ENVIRONMENT: { value: true, writable: true, configurable: true },
});
const { render, screen, fireEvent, cleanup, within, waitFor } = await import(
  "@testing-library/react"
);
const { default: Workspace } = await import(
  "../src/components/workspace/Workspace.tsx"
);
const { UpgradeProgress, UpgradeQuote } = await import(
  "../src/components/workspace/UpgradeFlow.tsx"
);
const { default: SandboxPayment } = await import(
  "../src/components/workspace/SandboxPayment.tsx"
);
const { POST: supportUnavailable } = await import(
  "../src/app/api/support/route.ts"
);
const { routeFromPath } = await import("../src/lib/workspace-routes.ts");
afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});

test("Agency homepage opens Client Hub and strategy", () => {
  render(<Workspace />);
  assert.ok(screen.getByRole("heading", { name: "Agency overview" }));
  fireEvent.click(
    within(
      screen.getByRole("navigation", { name: "Client navigation" }),
    ).getByRole("button", { name: /Lumi Cosmetics/ }),
  );
  assert.ok(screen.getByRole("heading", { name: "Lumi Cosmetics" }));
  fireEvent.click(screen.getByRole("button", { name: /View strategy/ }));
  assert.ok(screen.getByRole("heading", { name: "Marketing strategy & plan" }));
  assert.ok(screen.getByText("Increase brand awareness and product trial"));
});
test("Client dashboard opens campaign details from timeline and keeps client navigation", () => {
  render(<Workspace />);
  const clients = screen.getByRole("navigation", { name: "Client navigation" });
  fireEvent.click(
    within(clients).getByRole("button", { name: /Lumi Cosmetics/ }),
  );
  assert.equal(
    screen.queryByRole("complementary", { name: "Campaign details" }),
    null,
  );
  const summary = screen.getByRole("article", { name: "Campaign summary" });
  assert.ok(within(summary).getByRole("heading", { name: "Holiday Campaign" }));
  assert.ok(within(summary).getByText("In Progress"));
  assert.equal(window.location.pathname, "/clients/lumi");
  const campaignLink = within(summary).getByRole("link", { name: "Open campaign" });
  assert.equal(campaignLink.getAttribute("href"), "/clients/lumi/campaigns/Holiday%20Campaign");
  fireEvent.click(campaignLink);
  assert.ok(screen.getByRole("complementary", { name: "Campaign details" }));
  fireEvent.click(screen.getByRole("button", { name: "Close campaign details" }));
  assert.equal(window.location.pathname, "/clients/lumi/campaigns");
  assert.equal(screen.queryByRole("complementary", { name: "Campaign details" }), null);
  fireEvent.click(within(clients).getByRole("button", { name: "Overview" }));
  fireEvent.click(screen.getByRole("button", { name: "View strategy" }));
  assert.ok(screen.getByRole("complementary", { name: "Strategy resources" }));
  fireEvent.click(screen.getByRole("button", { name: "List" }));
  assert.ok(screen.getByRole("heading", { name: "Campaign List" }));
  fireEvent.click(screen.getByRole("button", { name: "Timeline" }));
  const timeline = screen.getByRole("region", { name: /Campaign timeline/ });
  for (const month of ["Oct 2026", "Nov 2026", "Dec 2026"]) {
    assert.ok(within(timeline).getByText(month));
  }
  fireEvent.click(
    screen.getByRole("button", { name: /Always-on Content, Oct/ }),
  );
  const rail = screen.getByRole("complementary", { name: "Campaign details" });
  assert.ok(within(rail).getByRole("heading", { name: "Always-on Content" }));
  assert.equal(window.location.pathname, "/clients/lumi/campaigns/Always-on%20Content");
  assert.equal(routeFromPath(window.location.pathname)?.page, "Client");
  fireEvent.click(within(rail).getByRole("button", { name: "Timeline" }));
  assert.ok(within(rail).getByText("Nov 30, 2026"));
});
test("Client summaries use their own creative brief when campaign details are unrecorded", () => {
  render(<Workspace />);
  const navigation = screen.getByRole("navigation", { name: "Client navigation" });
  for (const [name, campaign, creative, path] of [
    ["Maison Living", "Product Launch", /Highlight the materials/, "/clients/maison"],
    ["The Daily", "Brand Awareness", /Introduce the people/, "/clients/daily"],
  ] as const) {
    fireEvent.click(within(navigation).getByRole("button", { name }));
    assert.equal(window.location.pathname, path);
    const summary = screen.getByRole("article", { name: "Campaign summary" });
    assert.ok(within(summary).getByRole("heading", { name: campaign }));
    assert.ok(within(summary).getByText(creative));
    assert.ok(within(summary).getByText("Campaign dates and status are unavailable."));
    assert.equal(within(summary).queryByText("In Progress"), null);
    assert.equal(screen.queryByRole("complementary", { name: "Campaign details" }), null);
    fireEvent.click(within(summary).getByRole("link", { name: "Open campaign" }));
    const rail = screen.getByRole("complementary", { name: "Campaign details" });
    assert.ok(within(rail).getByRole("heading", { name: campaign }));
    fireEvent.click(within(rail).getByRole("button", { name: "Timeline" }));
    assert.ok(within(rail).getByText("No start or end date is recorded for this campaign."));
  }
});
test("Content filter, board view, detail and close", () => {
  render(<Workspace />);
  fireEvent.click(
    within(
      screen.getByRole("navigation", { name: "Workspace navigation" }),
    ).getByRole("button", { name: "Content" }),
  );
  fireEvent.change(screen.getByLabelText("Filter client"), {
    target: { value: "lumi" },
  });
  assert.ok(screen.getByText("2 items"));
  assert.equal(screen.queryByText("New collection launch KV"), null);
  fireEvent.click(screen.getByRole("button", { name: "Board" }));
  fireEvent.click(
    screen.getByRole("button", { name: /Holiday collection teaser/ }),
  );
  assert.ok(screen.getByRole("complementary", { name: "Content details" }));
  fireEvent.click(
    screen.getByRole("button", { name: "Close content details" }),
  );
  assert.equal(
    screen.queryByRole("complementary", { name: "Content details" }),
    null,
  );
});
test("Calendar and client content use the same schedule and filters", (context) => {
  context.mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-18T12:00:00Z") });
  render(<Workspace />);
  const workspace = screen.getByRole("navigation", {
    name: "Workspace navigation",
  });
  fireEvent.click(within(workspace).getByRole("button", { name: "Calendar" }));
  assert.ok(screen.getByRole("region", { name: "December content schedule" }));
  fireEvent.click(within(workspace).getByRole("button", { name: /Approvals/ }));
  assert.ok(screen.getByRole("heading", { name: "Review queue" }));
  assert.equal(screen.queryByText("Skincare routine tips"), null);
  const clients = screen.getByRole("navigation", { name: "Client navigation" });
  fireEvent.click(
    within(clients).getByRole("button", { name: /Lumi Cosmetics/ }),
  );
  fireEvent.click(
    within(
      screen.getByRole("navigation", { name: "Client sections" }),
    ).getByRole("button", { name: "Content" }),
  );
  assert.equal(screen.queryByLabelText("Filter client"), null);
  fireEvent.change(screen.getByLabelText("Filter status"), {
    target: { value: "Draft" },
  });
  fireEvent.click(
    within(screen.getByRole("group", { name: "Content views" })).getByRole(
      "button",
      { name: "Calendar" },
    ),
  );
  const schedule = screen.getByRole("region", {
    name: "December content schedule",
  });
  assert.ok(
    within(schedule).getByRole("button", { name: /Skincare routine tips/ }),
  );
  assert.equal(within(schedule).queryByText("Holiday collection teaser"), null);
});
test("Workspace plan comparison opens read-only billing views", () => {
  render(<Workspace />);
  fireEvent.click(screen.getByRole("button", { name: "Plans & usage" }));
  assert.ok(screen.getByRole("heading", { name: "Plans & usage" }));
  assert.ok(screen.getByText("Current", { exact: true }));
  fireEvent.click(screen.getByRole("button", { name: "Review downgrade" }));
  assert.equal(window.location.pathname, "/plans/review/starter");
  assert.ok(screen.getByText(/Sample usage exceeds Starter limits/));
  assert.ok(
    screen.getByText(/Scheduling requires a connected billing service/),
  );
  assert.equal(
    screen.queryByRole("button", { name: "Schedule downgrade" }),
    null,
  );
  fireEvent.click(screen.getByRole("button", { name: "Back to plans" }));
  fireEvent.click(screen.getByRole("button", { name: "Review upgrade" }));
  assert.ok(screen.getByRole("heading", { name: "Upgrade quote unavailable" }));
  assert.equal(
    screen.queryByRole("button", { name: /Confirm.*payment/i }),
    null,
  );
  fireEvent.click(screen.getByRole("button", { name: "Back to plans" }));
  fireEvent.click(
    screen.getByRole("button", { name: "Payment & recovery details" }),
  );
  assert.ok(
    screen.getByRole("heading", { name: "Payment status unavailable" }),
  );
});

test("Customer navigation excludes Explorer", () => {
  render(<Workspace />);
  assert.equal(screen.queryByText("System Explorer"), null);
  assert.equal(screen.queryByText(/US-0[1-6]|\bSCR\b/), null);
});

test("Workspace menu opens settings and saves demo guest permission changes", () => {
  render(<Workspace />);
  fireEvent.click(screen.getByRole("button", { name: "ApproveFlow workspace menu" }));
  assert.ok(screen.getByRole("button", { name: "Studio Agency" }));
  fireEvent.click(screen.getByRole("button", { name: "Workspace settings" }));
  fireEvent.click(screen.getByRole("button", { name: "Add guest" }));
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Review Guest" } });
  fireEvent.change(screen.getByLabelText("Sample email"), { target: { value: "review@example.com" } });
  fireEvent.click(screen.getByRole("button", { name: "Save guest" }));
  const permission = screen.getByLabelText("Permission for Review Guest") as HTMLSelectElement;
  fireEvent.change(permission, { target: { value: "View only" } });
  cleanup();
  render(<Workspace initialRoute={{ page: "Settings" }} />);
  assert.equal((screen.getByLabelText("Permission for Review Guest") as HTMLSelectElement).value, "View only");
  const row = screen.getByText("Review Guest").closest("li")!;
  fireEvent.click(within(row).getByRole("button", { name: "Remove guest" }));
  fireEvent.click(within(row).getByRole("button", { name: "Confirm removal" }));
  assert.equal(screen.queryByText("Review Guest"), null);
});

test("Project and content edits update the list and their right-side pages", () => {
  render(<Workspace initialRoute={{ page: "Client", client: "lumi", tab: "Projects" }} />);
  fireEvent.click(screen.getByRole("button", { name: "New project" }));
  fireEvent.change(screen.getByLabelText("Project name"), { target: { value: "Studio Review" } });
  fireEvent.change(screen.getByLabelText("Format"), { target: { value: "Reel" } });
  fireEvent.click(screen.getByRole("button", { name: "Create project" }));
  let panel = screen.getByRole("complementary", { name: "Project details" });
  fireEvent.click(within(panel).getByRole("button", { name: "Edit project" }));
  fireEvent.change(screen.getByLabelText("Project name"), { target: { value: "Studio Review edit" } });
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  panel = screen.getByRole("complementary", { name: "Project details" });
  assert.ok(within(panel).getByRole("heading", { name: "Studio Review edit" }));
  fireEvent.click(within(panel).getByRole("button", { name: "New content" }));
  fireEvent.change(screen.getByLabelText("Content title"), { target: { value: "Review deliverable" } });
  fireEvent.change(screen.getByLabelText("Format"), { target: { value: "Reel" } });
  fireEvent.change(screen.getByLabelText("Channel"), { target: { value: "Instagram" } });
  fireEvent.click(screen.getByRole("button", { name: "Create content" }));
  panel = screen.getByRole("complementary", { name: "Content details" });
  assert.ok(within(panel).getByText("Studio Review edit"));
  fireEvent.click(within(panel).getByRole("button", { name: "Edit content" }));
  fireEvent.change(screen.getByLabelText("Content title"), { target: { value: "Final deliverable" } });
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  panel = screen.getByRole("complementary", { name: "Content details" });
  assert.ok(within(panel).getByRole("heading", { name: "Final deliverable" }));
  fireEvent.click(within(panel).getByLabelText("Content actions"));
  fireEvent.click(within(panel).getByRole("button", { name: "Delete content" }));
  fireEvent.click(within(panel).getByRole("button", { name: "Confirm removal" }));
  assert.equal(screen.queryByRole("complementary", { name: "Content details" }), null);
  fireEvent.click(screen.getByRole("button", { name: "Studio Review edit" }));
  panel = screen.getByRole("complementary", { name: "Project details" });
  fireEvent.click(within(panel).getByRole("button", { name: "Delete project" }));
  fireEvent.click(within(panel).getByRole("button", { name: "Confirm removal" }));
  assert.equal(screen.queryByRole("button", { name: "Studio Review edit" }), null);
});

test("Sandbox checkout sends the chosen payment method through its API", async (context) => {
  const request = context.mock.method(globalThis, "fetch", async (_path: string, init?: RequestInit) =>
    init?.method === "POST"
      ? Response.json({ message: "Test processor unavailable" }, { status: 503 })
      : Response.json({ amount: 50450, currency: "VND", change_request_id: "demo", pending: true,
        billable_members: 2, cycle_ends_at: "2027-01-05T15:21:52.280Z" }),
  );
  render(<SandboxPayment attemptId="demo" />);
  await screen.findByRole("radio", { name: /Bank transfer/ });
  assert.equal(screen.getByText("Billable members in this quote").nextElementSibling?.textContent, "2");
  assert.ok(screen.getByText("Jan 5, 2027"));
  assert.ok(screen.getByText("Upgrading keeps your existing billing cycle."));
  assert.equal((screen.getByRole("button", { name: "Confirm demo payment" }) as HTMLButtonElement).disabled, true);
  assert.equal(screen.getAllByRole("radio").length, 3);
  fireEvent.click(screen.getByRole("radio", { name: /MoMo/ }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm demo payment" }));
  await screen.findByRole("alert");
  assert.deepEqual(request.mock.calls[1].arguments[0], "/api/sandbox/payment-attempts/demo/complete");
  assert.deepEqual(
    JSON.parse(String(request.mock.calls[1].arguments[1]?.body)),
    { result: "SUCCESSFUL", payment_method: "MOMO" },
  );
});

test("Strategy document saves edited goals and content pillars", () => {
  render(<Workspace initialRoute={{ page: "Client", client: "lumi", tab: "Strategy & plan" }} />);
  fireEvent.click(screen.getByRole("button", { name: "Strategy Document" }));
  fireEvent.click(screen.getByRole("button", { name: "Edit strategy" }));
  fireEvent.change(screen.getByLabelText("Business goal"), { target: { value: "Review goal" } });
  fireEvent.change(screen.getByLabelText(/Content pillars/), { target: { value: "Education\nSeasonal reviews" } });
  fireEvent.click(screen.getByRole("button", { name: "Save strategy" }));
  assert.ok(screen.getByText("Review goal"));
  assert.ok(screen.getByText("Seasonal reviews"));
  assert.equal(screen.queryByText("Product discovery"), null);
});

const memberContext = {
  subscription_id: "00000000-0000-0000-0000-000000000010",
  workspace_name: "Studio Agency",
  current_plan_id: "TIER_BASIC",
  status: "ACTIVE",
  cycle_ends_at: "2026-12-31T00:00:00Z",
  billable_members: 2,
  can_manage_billing: false,
  can_upgrade: false,
  usage: { projects: 18, guests: 8, storageGB: 21 },
  entitlements: {},
  open_change: null,
} satisfies SubscriptionContext;

test("An agency member can view live plan context with billing actions hidden", async (context) => {
  const request = context.mock.method(globalThis, "fetch", async () =>
    Response.json(memberContext),
  );
  render(<Workspace billingEnabled initialRoute={{ page: "Plans & usage" }} />);
  await screen.findByText("2 members");
  assert.equal(screen.queryByRole("button", { name: /review upgrade|review downgrade|payment recovery/i }), null);
  assert.equal(request.mock.callCount(), 1);
});

test("Plans & Usage Retry sends a fresh context request and restores the plan", async (context) => {
  const requests: Request[] = [];
  context.mock.method(globalThis, "fetch", async (path: string, init?: RequestInit) => {
    // Use native request validation so the test rejects a click event passed as a fetch signal.
    requests.push(new Request(new URL(path, window.location.origin), init));
    return requests.length === 1
      ? Response.json({ error_code: "SUB_CONTEXT_UNAVAILABLE" }, { status: 500 })
      : Response.json(memberContext);
  });

  render(<Workspace billingEnabled initialRoute={{ page: "Plans & usage" }} />);
  await screen.findByRole("heading", { name: "Unable to load plans" });
  assert.equal(screen.queryByText("2 active paid members"), null);
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));

  await screen.findByText("2 members");
  assert.equal(screen.queryByRole("heading", { name: "Unable to load plans" }), null);
  assert.deepEqual(requests.map(({ url, method }) => [new URL(url).pathname, method]), [
    ["/api/workspaces/studio-agency/subscription-context", "GET"],
    ["/api/workspaces/studio-agency/subscription-context", "GET"],
  ]);
});

test("Paid activation failure offers only activation retry and applies the returned plan", async (context) => {
  const failed = {
    change_request_id: "00000000-0000-0000-0000-000000000011",
    source_plan_id: "TIER_BASIC",
    target_plan_id: "TIER_PRO",
    current_plan_id: "TIER_BASIC",
    status: "ACTIVATION_FAILED",
    payment_session_url: null,
  };
  const applied = { ...failed, current_plan_id: "TIER_PRO", status: "APPLIED" };
  let appliedOnServer = false;
  const request = context.mock.method(globalThis, "fetch", async (path: string, options?: RequestInit) => {
    if (options?.method === "POST") {
      assert.equal(path, `/api/change-requests/${failed.change_request_id}/activation-attempts`);
      assert.match(JSON.parse(String(options.body)).idempotency_key, /^[0-9a-f-]{36}$/);
      appliedOnServer = true;
    }
    return Response.json(appliedOnServer ? applied : failed);
  });
  const noop = () => {};
  render(<UpgradeProgress id={failed.change_request_id} onBack={noop} onHome={noop} onApplied={noop} />);
  await screen.findByText("Basic is active");
  const progress = within(screen.getByRole("list", { name: "Upgrade progress" }));
  const checks = () => progress.getAllByRole<HTMLInputElement>("checkbox").map(({ checked, disabled }) => ({ checked, disabled }));
  assert.deepEqual(checks(), [
    { checked: true, disabled: true },
    { checked: false, disabled: true },
    { checked: false, disabled: true },
  ]);
  assert.ok(progress.getByRole("checkbox", { name: "Activation failed" }));
  assert.equal(screen.queryByRole("button", { name: "Retry payment" }), null);
  assert.equal(screen.queryByRole("link", { name: "Continue to demo payment" }), null);
  fireEvent.click(screen.getByRole("button", { name: "Retry activation" }));
  await screen.findByRole("heading", { name: "Pro is active" });
  assert.equal(checks().filter(({ checked }) => checked).length, 3);
  assert.equal(request.mock.calls.filter(({ arguments: [, init] }) => init?.method === "POST").length, 1);
});

test("Global search opens project context and the associated content filter", () => {
  render(<Workspace />);
  const search = screen.getByRole("searchbox", { name: "Search workspace" });
  fireEvent.focus(search);
  fireEvent.change(search, {
    target: { value: "Holiday Collection" },
  });
  const results = screen.getByRole("region", { name: "Projects" });
  fireEvent.click(
    within(results).getByRole("button", { name: /Holiday Collection/ }),
  );
  assert.equal(window.location.pathname, "/clients/lumi/projects");
  assert.ok(screen.getByRole("complementary", { name: "Project details" }));
  fireEvent.click(screen.getByRole("button", { name: "View project content" }));
  assert.equal(window.location.pathname, "/clients/lumi/content");
  assert.ok(screen.getByText("1 item"));
  assert.ok(screen.getByRole("button", { name: "Holiday collection teaser" }));
  assert.equal(
    screen.queryByRole("button", { name: "Skincare routine tips" }),
    null,
  );
});

test("Calendar month and agenda open the same content without resetting filters", (context) => {
  context.mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-18T12:00:00Z") });
  render(<Workspace />);
  fireEvent.click(screen.getByRole("button", { name: "Calendar" }));
  fireEvent.change(screen.getByLabelText("Filter client"), {
    target: { value: "maison" },
  });
  const calendar = screen.getByRole("region", {
    name: "December content schedule",
  });
  fireEvent.click(
    within(calendar).getByRole("button", { name: /New collection launch KV/ }),
  );
  fireEvent.keyDown(
    screen.getByRole("button", { name: "Close content details" }),
    { key: "Escape" },
  );
  fireEvent.click(within(calendar).getByRole("button", { name: "Agenda" }));
  assert.ok(
    within(calendar).getByRole("button", { name: /New collection launch KV/ }),
  );
  assert.equal(
    within(calendar).queryByRole("button", {
      name: /Holiday collection teaser/,
    }),
    null,
  );
  fireEvent.click(within(calendar).getByRole("button", { name: "Next month" }));
  const january = screen.getByRole("region", { name: "January content schedule" });
  assert.ok(within(january).getByText("0 items"));
  fireEvent.click(within(january).getByRole("button", { name: "Today" }));
  const december = screen.getByRole("region", { name: "December content schedule" });
  fireEvent.click(within(december).getByRole("button", { name: "Month" }));
  assert.equal(december.querySelector('[aria-current="date"]')?.getAttribute("datetime"), "2026-12-18");
  fireEvent.click(within(december).getByRole("button", { name: "Select Dec 21" }));
  assert.equal(within(december).getByRole("button", { name: "Select Dec 21" }).getAttribute("aria-pressed"), "true");
  assert.equal(december.querySelector('[aria-current="date"]')?.getAttribute("datetime"), "2026-12-18");
  assert.ok(within(december).getByText("2 items"));
  context.mock.timers.setTime(Date.parse("2027-01-01T00:00:00Z"));
  fireEvent.click(within(december).getByRole("button", { name: "Today" }));
  const current = screen.getByRole("region", { name: "January content schedule" });
  assert.equal(current.querySelector('[aria-current="date"]')?.getAttribute("datetime"), "2027-01-01");
  assert.equal(screen.getByLabelText<HTMLSelectElement>("Filter client").value, "maison");
});

test("Search distinguishes campaigns from projects and restores a campaign deep link", () => {
  render(<Workspace />);
  const search = screen.getByRole("searchbox", { name: "Search workspace" });
  fireEvent.focus(search);
  fireEvent.change(search, { target: { value: "holiday" } });
  assert.ok(screen.getByRole("region", { name: "Projects" }));
  const campaigns = screen.getByRole("region", { name: "Campaigns" });
  fireEvent.click(within(campaigns).getByRole("button", { name: /Holiday Campaign/ }));
  const path = "/clients/lumi/campaigns/Holiday%20Campaign";
  assert.equal(window.location.pathname, path);
  assert.ok(screen.getByRole("heading", { name: "Holiday Campaign" }));
  assert.ok(screen.getByText("Holiday Collection Launch"));
  assert.equal(routeFromPath("/clients/maison/campaigns/Holiday%20Campaign"), undefined);
  cleanup();
  render(<Workspace initialRoute={routeFromPath(path)} />);
  assert.ok(screen.getByRole("complementary", { name: "Campaign details" }));
  fireEvent.click(within(screen.getByRole("navigation", { name: "Client navigation" }))
    .getByRole("button", { name: "Maison Living" }));
  assert.equal(window.location.pathname, "/clients/maison");
  assert.equal(screen.queryByRole("complementary", { name: "Campaign details" }), null);
});

test("AP Support keeps a draft across routes, retries the real unavailable response and restores focus", async (context) => {
  const pending: Array<() => void> = [];
  const timeoutRequestId = "ba140a86-6232-48b3-b1fc-2c91292b3835";
  let supportCalls = 0;
  const requestBodies: RequestInit[] = [];
  context.mock.method(
    globalThis,
    "fetch",
    (path: string, init: RequestInit) => {
      if (path !== "/api/support") return Promise.resolve(Response.json(memberContext));
      requestBodies.push(init);
      return new Promise<Response>((resolve) => {
        const first = ++supportCalls === 1;
        pending.push(async () => resolve(first ? Response.json({ error: "private provider detail" }, {
          status: 504, headers: { "X-Request-ID": timeoutRequestId },
        }) : await supportUnavailable(new Request("http://localhost/api/support", { method: "POST" }))));
      });
    },
  );
  render(<Workspace billingEnabled />);
  await screen.findByText("Workspace session");
  fireEvent.click(screen.getByRole("button", { name: "Open AP Support" }));
  assert.equal(screen.queryByRole("button", { name: "Open AP Support" }), null);
  fireEvent.click(
    screen.getByRole("button", { name: "How do I upgrade my plan?" }),
  );
  fireEvent.click(within(screen.getByRole("navigation", { name: "Settings" })).getByRole("button", { name: "Plans & usage" }));
  const composer = screen.getByRole("textbox", {
    name: "Message AP Support",
  }) as HTMLTextAreaElement;
  assert.equal(composer.value, "How do I upgrade my plan?");
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
  assert.ok(screen.getByText("Sending…"));
  assert.equal(requestBodies.length, 1);
  pending.shift()?.();
  await waitFor(() => assert.match(screen.getByRole("alert").textContent ?? "", /took too long/));
  assert.ok(screen.getByText(`Request ID ${timeoutRequestId}`));
  assert.equal(screen.queryByText("private provider detail"), null);
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  assert.equal(requestBodies.length, 2);
  assert.deepEqual(
    requestBodies[0].body,
    requestBodies[1].body,
  );
  pending.shift()?.();
  await waitFor(() => assert.match(screen.getByRole("alert").textContent ?? "", /currently unavailable/));
  assert.equal(screen.getAllByText("How do I upgrade my plan?").length, 1);
  fireEvent.keyDown(composer, { key: "Escape" });
  assert.equal(
    document.activeElement,
    screen.getByRole("button", { name: "Open AP Support" }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Open AP Support" }));
  assert.ok(screen.getByRole("list", { name: "Conversation" }));
  fireEvent.click(screen.getByRole("button", { name: "New chat" }));
  assert.ok(screen.getByRole("heading", { name: "How can we help?" }));
});

test("Content editor keeps unsaved fields, discards by confirmation and closes pristine", () => {
  render(<Workspace initialRoute={{ page: "All content" }} />);
  const openEditor = () => fireEvent.click(screen.getByRole("button", { name: "New content" }));
  openEditor();
  const title = screen.getByLabelText<HTMLInputElement>("Content title");
  const brief = screen.getByLabelText<HTMLTextAreaElement>("Creative brief");
  fireEvent.change(title, { target: { value: "Working title" } });
  fireEvent.change(brief, { target: { value: "Draft brief" } });
  fireEvent.click(screen.getByRole("button", { name: "Close new content" }));
  assert.ok(screen.getByRole("dialog", { name: "Discard unsaved changes?" }));
  fireEvent.click(screen.getByRole("button", { name: "Keep editing" }));
  assert.equal(title.value, "Working title");
  assert.equal(brief.value, "Draft brief");
  fireEvent.keyDown(brief, { key: "Escape" });
  fireEvent.click(screen.getByRole("button", { name: "Discard changes" }));
  openEditor();
  assert.equal(screen.getByLabelText<HTMLInputElement>("Content title").value, "");
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  assert.equal(screen.queryByRole("dialog"), null);
});

test("AP Support waits for the server retry window and leaves retry manual", async (context) => {
  let calls = 0;
  context.mock.method(globalThis, "fetch", async (path: string) => {
    if (path !== "/api/support") return Response.json(memberContext);
    return ++calls === 1
      ? Response.json({ code: "SUPPORT_RATE_LIMIT" }, { status: 429, headers: { "Retry-After": "1" } })
      : Response.json({ reply: "Basic is active." });
  });
  render(<Workspace billingEnabled />);
  await screen.findByText("Workspace session");
  fireEvent.click(screen.getByRole("button", { name: "Open AP Support" }));
  const composer = screen.getByRole("textbox", { name: "Message AP Support" });
  const send = screen.getByRole<HTMLButtonElement>("button", { name: "Send message" });
  fireEvent.change(composer, { target: { value: "Current plan?" } });
  fireEvent.click(send);
  const retry = await screen.findByRole<HTMLButtonElement>("button", { name: "Retry" });
  assert.equal(retry.disabled, true);
  fireEvent.change(composer, { target: { value: "Another question" } });
  assert.equal(send.disabled, true);
  fireEvent.click(retry);
  assert.equal(calls, 1);
  await waitFor(() => assert.equal(retry.disabled, false), { timeout: 2_000 });
  assert.equal(calls, 1);
  fireEvent.click(retry);
  await screen.findByText("Basic is active.");
  assert.equal(calls, 2);
});

test("Support uses workspace access state, renders citations and clears answers on session expiry", async (context) => {
  let expired = false;
  let calls = 0;
  const requestId = "ba140a86-6232-48b3-b1fc-2c91292b3835";
  context.mock.method(globalThis, "fetch", async (path: string) => {
    if (path !== "/api/support") return Response.json(memberContext);
    calls++;
    return expired
      ? Response.json({}, { status: 401, headers: { "X-Request-ID": requestId } })
      : Response.json({ reply: "Basic is active.", citations: [{ id: "current-plan", label: "Current plan", href: "/plans" }] });
  });
  render(<Workspace billingEnabled />);
  await screen.findByText("Workspace session");
  fireEvent.click(screen.getByRole("button", { name: "Open AP Support" }));
  const send = () => {
    fireEvent.change(screen.getByRole("textbox", { name: "Message AP Support" }), { target: { value: "Current plan?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
  };
  send();
  assert.equal((await screen.findByRole("link", { name: "Current plan" })).getAttribute("href"), "/plans");
  expired = true;
  send();
  await screen.findByText(`Request ID ${requestId}`);
  assert.equal(screen.queryByText("Basic is active."), null);
  assert.equal(screen.queryByRole("button", { name: "Retry" }), null);
  assert.equal(screen.queryByRole("textbox", { name: "Message AP Support" }), null);
  assert.equal(calls, 2);
});


test("Subscription summary uses authenticated status, singular membership and same-request recovery", async (context) => {
  const requestId = "00000000-0000-0000-0000-000000000035";
  const change = {
    change_request_id: requestId,
    source_plan_id: "TIER_BASIC",
    target_plan_id: "TIER_PRO",
    current_plan_id: "TIER_BASIC",
    status: "ACTIVATION_FAILED",
    payment_session_url: null,
  };
  const request = context.mock.method(globalThis, "fetch", async (url: string) =>
    url.includes("/change-requests/")
      ? Response.json(change)
      : Response.json({ ...memberContext, billable_members: 1, can_manage_billing: true, open_change: change }),
  );
  render(<Workspace billingEnabled initialRoute={{ page: "Plans & usage" }} />);
  await screen.findByRole("heading", { name: "Current subscription" });
  assert.equal(screen.getByText("Billable members", { exact: true }).nextElementSibling?.textContent, "1 member");
  assert.ok(screen.getByText("Per billable member per month"));
  assert.ok(screen.getByText("Excludes VAT"));
  const cycle = screen.getByText("Billing cycle ends").nextElementSibling?.querySelector("time");
  assert.equal(cycle?.dateTime, memberContext.cycle_ends_at);
  assert.ok(screen.getByRole("button", { name: "Review activation recovery" }).classList.contains("filled"));
  assert.equal(screen.queryByRole("button", { name: "Retry payment" }), null);
  fireEvent.click(screen.getByRole("button", { name: "Review activation recovery" }));
  await screen.findByRole("button", { name: "Retry activation" });
  assert.equal(window.location.pathname, "/plans/status/" + requestId);
  assert.ok(request.mock.calls.some(({ arguments: [url] }) => url === "/api/change-requests/" + requestId));
});

test("Upgrade review displays the Billing System amounts and the existing cycle", async (context) => {
  const cycleEnd = "2027-01-05T15:21:52.280Z";
  context.mock.method(globalThis, "fetch", async () => Response.json({
    preview_id: "demo-preview",
    expires_at: new Date(Date.now() + 900_000).toISOString(),
    billable_members: 2,
    current_member_price: 79_000,
    target_member_price: 149_000,
    prorated_charge: 190_842,
    remaining_credit: 101_185,
    subtotal_before_vat: 89_657,
    discount_amount: 0,
    vat_amount: 8_966,
    final_payable_amount: 98_623,
    currency: "VND",
    cycle_ends_at: cycleEnd,
  }));
  render(<UpgradeQuote context={{ ...memberContext, can_upgrade: true }} onBack={() => {}} />);
  await screen.findByRole("heading", { name: "Payment summary" });
  assert.ok(screen.getByText(/2 billable members/));
  for (const [label, amount] of [
    ["Prorated Pro charge", "190.842"],
    ["Unused Basic credit", "−101.185"],
    ["Net before VAT", "89.657"],
    ["Demo VAT", "8.966"],
    ["Total payable today", "98.623"],
  ]) {
    assert.ok(screen.getByText(label).nextElementSibling?.textContent?.startsWith(amount), label);
  }
  assert.equal(screen.getByText("Jan 5, 2027").getAttribute("datetime"), cycleEnd);
  assert.ok(screen.getByText("Upgrading keeps your existing billing cycle."));
  assert.equal(screen.queryByText(/estimated next/i), null);
});

test("Public showcase ignores local changes and preserves navigation, search and record inspection", (t) => {
  const storageKey = "approveflow:studio-agency:workspace-demo:v1";
  const saved = JSON.stringify({ content: [], projects: [], guests: [], strategy: { lumi: { goal: "Private local draft" } } });
  window.localStorage.setItem(storageKey, saved);
  const storage = window.Storage.prototype;
  const read = t.mock.method(storage, "getItem", storage.getItem);
  const write = t.mock.method(storage, "setItem", storage.setItem);
  const api = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 500 }));
  Object.defineProperty(globalThis, "indexedDB", {
    configurable: true,
    get() { throw new Error("Showcase must not open browser attachments"); },
  });
  t.after(() => Reflect.deleteProperty(globalThis, "indexedDB"));

  render(<Workspace readOnly />);
  assert.ok(screen.getByText("Read-only showcase"));
  assert.equal(screen.queryByRole("button", { name: "Open AP Support" }), null);

  const search = screen.getByRole("searchbox", { name: "Search workspace" });
  fireEvent.focus(search);
  fireEvent.change(search, { target: { value: "Holiday Collection" } });
  fireEvent.click(within(screen.getByRole("region", { name: "Projects" }))
    .getByRole("button", { name: /Holiday Collection/ }));
  const project = within(screen.getByRole("complementary", { name: "Project details" }));
  for (const name of ["Edit project", "Delete project", "New content"]) {
    assert.equal(project.queryByRole("button", { name }), null);
  }
  assert.equal(screen.queryByRole("button", { name: "New project" }), null);
  fireEvent.click(project.getByRole("button", { name: "Files" }));
  assert.ok(project.getByText("No sample attachments."));
  fireEvent.click(project.getByRole("button", { name: "Details" }));
  fireEvent.click(project.getByRole("button", { name: /View project content/ }));

  fireEvent.click(screen.getByRole("button", { name: "Holiday collection teaser" }));
  const content = within(screen.getByRole("complementary", { name: "Content details" }));
  assert.equal(content.queryByRole("button", { name: "Edit content" }), null);
  assert.equal(content.queryByLabelText("Content actions"), null);
  fireEvent.click(content.getByRole("button", { name: "Files" }));
  assert.ok(content.getByText("No sample attachments."));
  fireEvent.click(content.getByRole("button", { name: "Close content details" }));
  fireEvent.click(within(screen.getByRole("navigation", { name: "Client sections" }))
    .getByRole("button", { name: "Strategy & Plan" }));
  fireEvent.click(screen.getByRole("button", { name: "Strategy Document" }));
  assert.ok(screen.getByText("Increase brand awareness and product trial"));
  assert.equal(screen.queryByText("Private local draft"), null);
  assert.equal(screen.queryByRole("button", { name: "Edit strategy" }), null);

  const nav = within(screen.getByRole("navigation", { name: "Workspace navigation" }));
  fireEvent.click(nav.getByRole("button", { name: "Content" }));
  fireEvent.change(screen.getByLabelText("Filter client"), { target: { value: "lumi" } });
  assert.ok(screen.getByText("2 items"));
  assert.equal(screen.queryByRole("button", { name: "New content" }), null);
  fireEvent.click(nav.getByRole("button", { name: "Calendar" }));
  assert.ok(screen.getByRole("heading", { name: "Calendar" }));
  const settings = within(screen.getByRole("navigation", { name: "Settings" }));
  fireEvent.click(settings.getByRole("button", { name: "Files" }));
  assert.ok(screen.getByText("No sample files."));
  assert.equal(screen.queryByLabelText("Upload files"), null);
  fireEvent.click(settings.getByRole("button", { name: "Plans & usage" }));
  assert.ok(screen.getByText("Full entitlement matrix"));
  for (const name of [/review upgrade/i, /review downgrade/i, /payment.*recovery/i, /sign in/i]) {
    assert.equal(screen.queryByRole("button", { name }), null);
  }
  fireEvent.click(screen.getByRole("button", { name: "View guest approvers" }));
  assert.ok(screen.getByText("Emma Carter"));
  assert.equal(screen.queryByRole("combobox", { name: /Permission for/ }), null);
  assert.equal(screen.queryByRole("button", { name: /Add guest|Remove guest/ }), null);

  assert.equal(read.mock.callCount(), 0);
  assert.equal(write.mock.callCount(), 0);
  assert.equal(api.mock.callCount(), 0);
  assert.equal(window.localStorage.getItem(storageKey), saved);
});
