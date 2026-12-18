import { eventTypes, workspaces } from "./database.mjs";

const stories = [
  ["US-01", "View plans and usage", "spec-cards/US-01-view-plans.md", "UAT-01"],
  ["US-02", "Preview upgrade quote", "spec-cards/US-02-preview-upgrade-quote.md", "UAT-02"],
  ["US-03", "Confirm, pay and activate", "spec-cards/US-03-confirm-pay-activate.md", "UAT-02–04"],
];
const evidencePath = "docs/11-live-demo/test-evidence.md";
export const documents = new Map([
  ...stories.map(([id, , path]) => [id, path]),
  ["states", "docs/03-process-and-states/state-transition-models.md"],
  ["rules", "docs/03-process-and-states/business-rules.md"],
  ["api", "docs/05-data-and-integration/api-contracts.md"],
  ["sql", "docs/05-data-and-integration/sql-invariants.md"],
  ["evidence", evidencePath],
]);

const tabs = { flow: "System flow", events: "Runtime events", requirements: "Requirements" };
const steps = [
  ["View plan", "US-01"], ["Billing quote", "US-02"], ["Confirm SCR", "US-03"],
  ["Verify payment", "US-03"], ["Activate plan", "US-03"],
];
const labels = new Map([
  ["UPGRADE_QUOTE_CREATED", "Upgrade quote created"], ["UPGRADE_CONFIRMED", "Upgrade confirmed"],
  ["PAYMENT_FAILED", "Payment failed"], ["PAYMENT_RETRIED", "Payment retried"],
  ["PAYMENT_VERIFIED", "Payment verified"], ["ACTIVATION_FAILED", "Activation failed"],
  ["ENTITLEMENTS_APPLIED", "Entitlements applied"],
]);

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (letter) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[letter]);
const doc = (id, label) => `<a href="/explorer/docs/${id}" target="_blank" rel="noopener">${label}</a>`;
const brand = `<div class="brand"><span class="brand-icon" aria-hidden="true">◇</span>
  <div><strong>System Explorer</strong><small>ApproveFlow</small></div></div>`;

function document(title, body, script = "") {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title} · ApproveFlow</title><link rel="stylesheet" href="/explorer/styles.css">
    ${script}</head><body>${body}</body></html>`;
}

export function signIn(error = "") {
  return document("Operator sign-in", `<main class="login"><section class="panel">
    ${brand}<h1>Operator sign-in</h1>
    <p>Use the Explorer passphrase you set in Terminal.</p>
    ${error ? `<p class="error" role="alert">${escapeHtml(error)}</p>` : ""}
    <form action="/explorer/session" method="post">
      <label for="passphrase">Explorer passphrase</label>
      <input id="passphrase" name="passphrase" type="password" autocomplete="current-password" maxlength="256" required autofocus>
      <button class="primary">Sign in</button>
    </form>
  </section></main>`);
}

function requirements() {
  return `<div class="columns"><section class="panel">
    <h2>Requirement references</h2><div class="table-scroll"><table>
      <thead><tr><th>Story</th><th>Purpose</th><th>Human UAT</th></tr></thead>
      <tbody>${stories.map(([id, title, , uat]) =>
        `<tr><td>${doc(id, id)}</td><td>${title}</td><td>${doc("evidence", uat)} <span class="badge success">PASS</span></td></tr>`,
      ).join("")}</tbody></table></div></section>
    <section class="panel references"><h2>Traceability</h2>
      ${doc("rules", "Business rules")}${doc("states", "State transitions")}
      ${doc("api", "API contracts")}${doc("sql", "SQL invariants")}${doc("evidence", "Test evidence")}
    </section></div>`;
}

function runtime(tab, { workspace, correlation }) {
  return `<section class="panel runtime">
    <header class="panel-header"><div><h2>Persisted events</h2><p>Journey 1 · Supabase · Vietnam time (ICT, 24-hour)</p></div>
      <div class="refresh"><label><input id="auto-refresh" type="checkbox" checked> Auto-refresh (5s)</label>
        <button id="refresh" type="button">Refresh</button></div></header>
    <form id="filters" class="filters" method="get" action="/explorer">
      <input type="hidden" name="tab" value="${tab}">
      <div><label for="workspace">Workspace</label><select id="workspace" name="workspace">
        ${Array.from(workspaces, ([slug, name]) => `<option value="${slug}"${slug === workspace ? " selected" : ""}>${name}</option>`).join("")}
      </select></div>
      <div><label for="run">Executed run</label><select id="run" disabled><option value="">Latest run</option></select></div>
      <div><label for="correlation">Correlation ID</label><input id="correlation" name="correlation" value="${escapeHtml(correlation ?? "")}" placeholder="Search by UUID" maxlength="36" spellcheck="false"></div>
      <div><label for="event-type">Event type</label><select id="event-type"><option value="">All event types</option>
        ${eventTypes.map((type) => `<option value="${type}">${labels.get(type)}</option>`).join("")}
      </select></div>
      <button type="submit">Apply</button>
    </form>
    <p id="status" class="notice" role="status">Connecting to Supabase…</p>
    <div id="trace" class="trace" hidden><div><span class="field-label">Correlation ID</span><code id="trace-id"></code></div>
      <div><span class="field-label">Change request</span><code id="request-id"></code></div><span id="request-state" class="badge"></span></div>
    <div class="table-scroll"><table><thead><tr><th>Time (ICT)</th><th>Event</th><th>Previous state</th><th>New state</th></tr></thead>
      <tbody id="events"></tbody></table></div>
    <noscript><p>Enable JavaScript to load runtime events.</p></noscript>
  </section>`;
}

export function explorer(tab, selection, customerOrigin) {
  const activeTab = Object.hasOwn(tabs, tab) ? tab : "flow";
  const tabLink = (tabName) => {
    const query = new URLSearchParams({ tab: tabName, workspace: selection.workspace });
    if (selection.correlation) query.set("correlation", selection.correlation);
    return escapeHtml(`/explorer?${query}`);
  };
  const content = activeTab === "requirements" ? requirements() : runtime(activeTab, selection);
  const flow = activeTab === "flow" ? `<section class="panel">
    <h2>Self-service upgrade <span class="badge">Expected flow</span></h2>
    <ol class="steps">${steps.map(([step, ref]) => `<li><strong>${step}</strong>${doc(ref, ref)}</li>`).join("")}</ol>
  </section>` : "";
  return document(tabs[activeTab], `<div class="shell">
    <aside class="sidebar">${brand}<nav aria-label="System Explorer">
      ${Object.entries(tabs).map(([key, label]) =>
        `<a href="${tabLink(key)}" data-tab="${key}"${key === activeTab ? ' aria-current="page"' : ""}>${label}</a>`,
      ).join("")}</nav><span class="side-note">Read-only · Journey 1</span></aside>
    <div class="main"><header class="top"><span class="badge">Operator view</span>
      <div class="top-actions"><a href="${customerOrigin}" target="_blank" rel="noopener">Open customer app ↗</a>
        <form method="post" action="/explorer/sign-out"><button>Sign out</button></form></div></header>
    <main class="content"><h1>${tabs[activeTab]}</h1>${flow}${content}</main></div></div>`,
    activeTab === "requirements" ? "" : '<script type="module" src="/explorer/runtime.js"></script>');
}
