import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://localhost",
});
Object.defineProperties(globalThis, {
  window: { value: dom.window, configurable: true },
  document: { value: dom.window.document, configurable: true },
  navigator: { value: dom.window.navigator, configurable: true },
  HTMLElement: { value: dom.window.HTMLElement, configurable: true },
  Node: { value: dom.window.Node, configurable: true },
  IS_REACT_ACT_ENVIRONMENT: { value: true, writable: true, configurable: true },
});
const { render, screen, fireEvent, cleanup, within } = await import(
  "@testing-library/react"
);
const { default: Workspace } = await import(
  "../src/components/workspace/Workspace.tsx"
);
afterEach(() => cleanup());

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
  const overviewRail = screen.getByRole("complementary", {
    name: "Campaign details",
  });
  assert.ok(
    within(overviewRail).getByRole("heading", { name: "Holiday Campaign" }),
  );
  fireEvent.click(
    within(overviewRail).getByRole("button", {
      name: "Close campaign details",
    }),
  );
  assert.equal(
    screen.queryByRole("complementary", { name: "Campaign details" }),
    null,
  );
  fireEvent.click(screen.getByRole("button", { name: "View strategy" }));
  assert.ok(screen.getByRole("complementary", { name: "Strategy resources" }));
  fireEvent.click(screen.getByRole("button", { name: "List" }));
  assert.ok(screen.getByRole("heading", { name: "Campaign List" }));
  fireEvent.click(screen.getByRole("button", { name: "Timeline" }));
  fireEvent.click(
    screen.getByRole("button", { name: /Skincare Routine Tips, Oct/ }),
  );
  const rail = screen.getByRole("complementary", { name: "Campaign details" });
  assert.ok(within(rail).getByRole("heading", { name: "Always-on Content" }));
  fireEvent.click(within(rail).getByRole("button", { name: "Timeline" }));
  assert.ok(within(rail).getByText("Nov 30, 2026"));
});
test("Content filter, board view, detail and close", () => {
  render(<Workspace />);
  fireEvent.click(
    within(
      screen.getByRole("navigation", { name: "Workspace navigation" }),
    ).getByRole("button", { name: "All content" }),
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
test("Calendar and client content use the same schedule and filters", () => {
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
test("Workspace plan comparison has non-mutating downgrade warning", () => {
  render(<Workspace />);
  fireEvent.click(screen.getByRole("button", { name: "Plans & usage" }));
  assert.ok(screen.getByRole("heading", { name: "Plans & usage" }));
  assert.equal(
    (screen.getByRole("button", { name: "Current plan" }) as HTMLButtonElement)
      .disabled,
    true,
  );
  fireEvent.click(screen.getByRole("button", { name: "Review downgrade" }));
  assert.ok(screen.getByText(/18 projects exceeds the target cap of 10/));
  assert.ok(screen.getByText(/no SCR created/));
  fireEvent.click(screen.getByRole("button", { name: "Close plan review" }));
  assert.equal(
    screen.queryByText(/18 projects exceeds the target cap of 10/),
    null,
  );
});
test("Explorer exposes references but no fabricated activity", () => {
  render(<Workspace />);
  fireEvent.click(screen.getByRole("button", { name: "System Explorer" }));
  assert.ok(screen.getByRole("heading", { name: "System Explorer" }));
  assert.ok(screen.getByText(/No runtime trace or AI response is fabricated/));
  assert.equal(
    screen.getAllByRole("link", { name: /Read baseline specification/ }).length,
    3,
  );
});
