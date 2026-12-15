"use client";

import { useState } from "react";
import {
  Layers3,
  House,
  Files,
  CalendarDays,
  CheckCircle2,
  Settings,
  Search,
  ChevronRight,
  Building2,
  Folder,
  Target,
  Users,
  MessageSquare,
  FileText,
  List,
  Columns3,
  X,
  ArrowUpRight,
  Clock,
  Sparkles,
  Workflow,
  Check,
  ShieldCheck,
  ChartNoAxesColumnIncreasing,
} from "lucide-react";
import {
  plans,
  classifyPlanChange,
  limitLabel,
  vnd,
  type Plan,
  type PlanCode,
} from "../../lib/entitlements/catalogue";
import {
  clients,
  items,
  statuses,
  usage,
  type Client,
  type ContentItem,
  type ClientId,
  type ContentStatus,
} from "../../lib/demo/fixtures";

type Page =
  | "Home"
  | "All content"
  | "Approvals"
  | "Calendar"
  | "Client"
  | "Plans & usage"
  | "System Explorer";
type ClientTab =
  | "Overview"
  | "Strategy & plan"
  | "Campaigns"
  | "Projects"
  | "Content";
type View = "Table" | "Board" | "Calendar";
const current = plans[1];
const clientName = (id: ClientId) => clients.find((c) => c.id === id)!.name;
const statusClass = (status: ContentStatus) =>
  status === "Approved"
    ? "approved"
    : status === "In review"
      ? "review"
      : status === "Changes requested"
        ? "changes"
        : "";
const REPO =
  "https://github.com/mindynguyen-ba/approveflow-subscription-spec/blob/main/";
function Status({ status }: { status: ContentStatus }) {
  return (
    <span className={"badge " + statusClass(status)}>
      <span className="status-dot" />
      {status}
    </span>
  );
}
function Quota({
  used,
  limit,
  unit = "",
}: {
  used: number;
  limit: number | null;
  unit?: string;
}) {
  return (
    <>
      <div className="spread">
        <span>
          {used}
          {unit} / {limit === null ? "Unlimited" : limit + unit}
        </span>
        <span className="small muted">
          {limit === null ? "" : Math.round((used / limit) * 100) + "%"}
        </span>
      </div>
      {limit !== null && (
        <div className="quota-bar">
          <div style={{ width: Math.min(100, (used / limit) * 100) + "%" }} />
        </div>
      )}
    </>
  );
}
function ContentRows({
  rows,
  onSelect,
  view,
}: {
  rows: ContentItem[];
  onSelect: (item: ContentItem) => void;
  view: View;
}) {
  if (!rows.length)
    return (
      <div className="card empty">No sample content matches these filters.</div>
    );
  if (view === "Board")
    return (
      <div className="board">
        {statuses.map((status) => (
          <section className="lane" key={status}>
            <div className="spread">
              <Status status={status} />
              <span className="muted small">
                {rows.filter((r) => r.status === status).length}
              </span>
            </div>
            {rows
              .filter((r) => r.status === status)
              .map((r) => (
                <button className="card" key={r.id} onClick={() => onSelect(r)}>
                  <h3>{r.title}</h3>
                  <p className="muted small">
                    {clientName(r.client)} · {r.format}
                  </p>
                  <p className="small" style={{ marginTop: 10 }}>
                    {r.due}
                  </p>
                </button>
              ))}
          </section>
        ))}
      </div>
    );
  if (view === "Calendar")
    return (
      <section className="calendar-list" aria-label="December content schedule">
        {[...rows]
          .sort(
            (a, b) => Number(a.due.split(" ")[1]) - Number(b.due.split(" ")[1]),
          )
          .map((r) => (
            <button
              key={r.id}
              className="card calendar-day"
              onClick={() => onSelect(r)}
            >
              <span className="day">{r.due}</span>
              <span style={{ flex: 1, textAlign: "left" }}>
                <strong>{r.title}</strong>
                <br />
                <span className="muted small">
                  {clientName(r.client)} · {r.format}
                </span>
              </span>
              <Status status={r.status} />
            </button>
          ))}
      </section>
    );
  return (
    <div className="table-wrap">
      <table className="data">
        <thead>
          <tr>
            {[
              "Content",
              "Client",
              "Project",
              "Format",
              "Status",
              "Due",
              "Owner",
            ].map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
                <button
                  className="table-btn label-row"
                  onClick={() => onSelect(r)}
                >
                  <FileText size={15} />
                  {r.title}
                </button>
              </td>
              <td>{clientName(r.client)}</td>
              <td>{r.project}</td>
              <td>{r.format}</td>
              <td>
                <Status status={r.status} />
              </td>
              <td>{r.due}</td>
              <td>
                <span className="avatar" style={{ width: 25, height: 25 }}>
                  {r.owner}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Strategy({ client }: { client: Client }) {
  return (
    <section>
      <div className="section-header">
        <h2>Marketing strategy & plan</h2>
        <span className="badge accent">Q4 · sample</span>
      </div>
      <p className="muted">{client.tagline}</p>
      <div className="strategy-grid">
        <article className="card">
          <Target size={20} />
          <h3>Business goal</h3>
          <p>{client.goal}</p>
        </article>
        <article className="card">
          <Users size={20} />
          <h3>Target audience</h3>
          <p>{client.audience}</p>
        </article>
        <article className="card">
          <MessageSquare size={20} />
          <h3>Key message</h3>
          <p>{client.message}</p>
        </article>
      </div>
      <article className="card">
        <h3>Content pillars</h3>
        <div className="pillar-row">
          {client.pillars.map((p) => (
            <span key={p} className="badge accent">
              {p}
            </span>
          ))}
        </div>
      </article>
      <div className="section-header">
        <h2>Campaign plan</h2>
        <span className="muted small">Oct – Dec 2026 · illustrative</span>
      </div>
      <div className="card campaigns">
        {client.campaigns.map((c, i) => (
          <div className="campaign" key={c}>
            <span>{c}</span>
            <div className="timeline" aria-label={c + " sample duration"}>
              <div
                style={{
                  width: i === 0 ? "62%" : "43%",
                  marginLeft: i === 0 ? "3%" : "38%",
                  background: i === 0 ? "#c6b5d6" : "#adc7b5",
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
function PlanPage() {
  const [target, setTarget] = useState<PlanCode | null>(null);
  const candidate = plans.find((p) => p.code === target);
  const transition = candidate ? classifyPlanChange(current, candidate) : null;
  const features: { label: string; value: (p: Plan) => string }[] = [
    { label: "Active projects", value: (p) => limitLabel(p.projects) },
    { label: "Client guest approvers", value: (p) => limitLabel(p.guests) },
    { label: "Storage", value: (p) => p.storageGB + " GB" },
    { label: "Maximum single file", value: (p) => p.fileSize },
    {
      label: "Automation runs / month",
      value: (p) => limitLabel(p.automationRuns),
    },
    { label: "Active automations", value: (p) => limitLabel(p.workflows) },
    { label: "Version history", value: (p) => p.versionDays + " days" },
    { label: "Integrations", value: (p) => limitLabel(p.integrations) },
    { label: "List, board, calendar", value: () => "Included" },
    {
      label: "Timeline & Gantt",
      value: (p) => (p.timeline ? "Included" : "—"),
    },
    {
      label: "Approval workflows",
      value: (p) => (p.approval ? "Included" : "—"),
    },
    { label: "Workflow automation", value: (p) => p.automation },
    { label: "Dashboard reporting", value: (p) => p.reporting },
    { label: "Developer API", value: (p) => p.api },
    {
      label: "Outbound webhooks",
      value: (p) => (p.webhooks ? "Included" : "—"),
    },
    { label: "Custom roles", value: (p) => (p.customRoles ? "Included" : "—") },
    { label: "Security audit log", value: (p) => p.auditDays + " days" },
    { label: "Data export", value: (p) => p.exportFormats.join(", ") },
    {
      label: "Support response target",
      value: (p) => p.supportHours + " hours",
    },
  ];
  return (
    <>
      <div className="heading">
        <div>
          <h1>Plans & usage</h1>
          <p className="muted">Manage your agency workspace subscription.</p>
        </div>
        <span className="badge approved">● Basic · sample current plan</span>
      </div>
      <div className="notice">
        Catalogue preview only. Prices and quota limits follow the
        specification; usage is sample data. Checkout, billing, entitlement
        activation and plan changes are not connected yet.
      </div>
      <div className="usage-grid">
        {[
          {
            label: "Active projects",
            used: usage.projects,
            limit: current.projects,
          },
          {
            label: "Guest approvers",
            used: usage.guests,
            limit: current.guests,
          },
          {
            label: "Storage",
            used: usage.storageGB,
            limit: current.storageGB,
            unit: " GB",
          },
        ].map((q) => (
          <article className="card" key={q.label}>
            <p className="muted small" style={{ marginBottom: 12 }}>
              {q.label}
            </p>
            <Quota {...q} />
          </article>
        ))}
      </div>
      <div className="section-header">
        <h2>Compare plans</h2>
        <span className="muted small">Monthly · VND · excludes VAT</span>
      </div>
      <div className="plan-grid">
        {plans.map((p) => (
          <article
            className={
              "card plan " + (p.code === current.code ? "current" : "")
            }
            key={p.code}
          >
            <div className="spread">
              <h2>{p.name}</h2>
              {p.code === current.code && (
                <span className="badge accent">Current</span>
              )}
            </div>
            <div>
              <div className="price">{vnd(p.price)}</div>
              <p className="muted small">per active member / month</p>
            </div>
            <p className="muted small plan-description">
              {p.rank === 1
                ? "Small teams getting started."
                : p.rank === 2
                  ? "Growing teams with multiple projects."
                  : "Advanced automation and governance."}
            </p>
            <ul className="features">
              <li>
                <Check size={15} />
                {limitLabel(p.projects)} active projects
              </li>
              <li>
                <Check size={15} />
                {p.guests} guest approvers
              </li>
              <li>
                <Check size={15} />
                {p.storageGB} GB storage
              </li>
              <li>
                <Check size={15} />
                {p.approval
                  ? "Approval workflows"
                  : "List, board and calendar views"}
              </li>
            </ul>
            <button
              className={p.rank > current.rank ? "primary" : "outline"}
              disabled={p.code === current.code}
              onClick={() => setTarget(p.code)}
            >
              {p.code === current.code
                ? "Current plan"
                : p.rank > current.rank
                  ? "Review upgrade"
                  : "Review downgrade"}
            </button>
          </article>
        ))}
      </div>
      {candidate && (
        <section className="card" style={{ marginTop: 16 }}>
          <div className="spread">
            <h2>
              {current.name} → {candidate.name}
            </h2>
            <button
              className="icon-btn"
              aria-label="Close plan review"
              onClick={() => setTarget(null)}
            >
              <X size={18} />
            </button>
          </div>
          <p className="muted">
            {transition === "UPGRADE"
              ? "Immediate only after verified payment and successful entitlement activation. An authoritative Billing System quote is required."
              : "Scheduled at the billing-cycle boundary. Existing data is preserved; only over-quota new activity is restricted."}
          </p>
          <div className="notice">
            {candidate.projects !== null && usage.projects > candidate.projects
              ? `Sample usage: ${usage.projects} projects exceeds the target cap of ${candidate.projects}. No existing projects are deleted.`
              : "Target project quota: " +
                limitLabel(candidate.projects) +
                ". This preview does not change the subscription."}
          </div>
          <p className="small muted">
            Read-only preview · no SCR created · no payment made
          </p>
        </section>
      )}
      <div className="section-header">
        <h2>Full entitlement matrix</h2>
      </div>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Capability</th>
              {plans.map((p) => (
                <th key={p.code}>{p.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {features.map((f) => (
              <tr key={f.label}>
                <td>{f.label}</td>
                {plans.map((p) => (
                  <td key={p.code}>{f.value(p)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small" style={{ marginTop: 10 }}>
        Client guest approvers are not billable. Source:{" "}
        <a
          className="rule-link"
          href={REPO + "docs/01-business-context/plan-catalogue.md"}
          target="_blank"
          rel="noreferrer"
        >
          Plan Catalogue
        </a>
        .
      </p>
    </>
  );
}
function Explorer() {
  return (
    <>
      <div className="heading">
        <div>
          <h1>System Explorer</h1>
          <p className="muted">
            Portfolio reference, separate from the agency experience.
          </p>
        </div>
        <span className="badge accent">Foundation</span>
      </div>
      <div className="notice">
        No runtime trace or AI response is fabricated. Execution logs,
        database-backed events and Gemini Copilot will be connected during
        implementation.
      </div>
      {[
        {
          name: "01 · Self-service upgrade",
          stories: "US-01 – US-03",
          detail:
            "Subscription context → quote → payment callback → entitlement activation",
          path: "spec-cards/US-03-confirm-pay-activate.md",
        },
        {
          name: "02 · Scheduled downgrade",
          stories: "US-04 – US-05",
          detail: "Quota impact → schedule/cancel → cycle-end revalidation",
          path: "spec-cards/US-04-schedule-execute-downgrade.md",
        },
        {
          name: "03 · Payment failure recovery",
          stories: "US-06",
          detail: "Recurring failure → grace period → restriction → restore",
          path: "spec-cards/US-06-payment-failure-recovery.md",
        },
      ].map((s) => (
        <article className="card" key={s.name} style={{ marginBottom: 12 }}>
          <div className="spread">
            <h2>{s.name}</h2>
            <span className="badge">{s.stories}</span>
          </div>
          <p>{s.detail}</p>
          <a
            className="rule-link small"
            href={REPO + s.path}
            target="_blank"
            rel="noreferrer"
          >
            Read baseline specification ↗
          </a>
        </article>
      ))}
    </>
  );
}
export default function Workspace() {
  const [page, setPage] = useState<Page>("Home");
  const [clientId, setClientId] = useState<ClientId>("lumi");
  const [tab, setTab] = useState<ClientTab>("Overview");
  const [view, setView] = useState<View>("Table");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All clients");
  const [status, setStatus] = useState("All statuses");
  const [detail, setDetail] = useState<ContentItem | null>(null);
  const selectedClient = clients.find((c) => c.id === clientId)!;
  const navigate = (next: Page) => {
    setPage(next);
    setDetail(null);
    setQuery("");
    setFilter("All clients");
    setStatus("All statuses");
    setView(next === "Calendar" ? "Calendar" : "Table");
  };
  const selectClient = (id: ClientId, next: ClientTab = "Overview") => {
    navigate("Client");
    setClientId(id);
    setTab(next);
  };
  const filtered = items.filter(
    (r) =>
      (page !== "Client" || r.client === clientId) &&
      (page !== "Approvals" ||
        ["In review", "Changes requested"].includes(r.status)) &&
      (filter === "All clients" || r.client === filter) &&
      (status === "All statuses" || r.status === status) &&
      [
        r.title,
        r.campaign,
        r.project,
        r.format,
        r.channel,
        clientName(r.client),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const navs = [
    { label: "Home", Icon: House },
    { label: "All content", Icon: Files },
    { label: "Approvals", Icon: CheckCircle2 },
    { label: "Calendar", Icon: CalendarDays },
  ] as const;
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <Layers3 size={19} />
          </span>
          ApproveFlow
        </div>
        <div className="workspace-name">
          <div className="avatar">SA</div>
          <div>
            Studio Agency<div className="sub">Agency workspace</div>
          </div>
        </div>
        <nav className="nav-group" aria-label="Workspace navigation">
          <span className="nav-label">Workspace</span>
          {navs.map(({ label, Icon }) => (
            <button
              className={"nav " + (page === label ? "active" : "")}
              key={label}
              onClick={() => navigate(label)}
            >
              <Icon size={17} />
              {label}
              {label === "Approvals" && (
                <span className="count">
                  {items.filter((i) => i.status === "In review").length}
                </span>
              )}
            </button>
          ))}
        </nav>
        <nav className="nav-group" aria-label="Client navigation">
          <span className="nav-label">Clients</span>
          {clients.map((c) => (
            <div key={c.id}>
              <button
                className={
                  "nav " +
                  (page === "Client" && clientId === c.id ? "active" : "")
                }
                onClick={() => selectClient(c.id)}
              >
                <span
                  className="avatar"
                  style={{
                    width: 21,
                    height: 21,
                    fontSize: 9,
                    background: c.color + "66",
                  }}
                >
                  {c.initials}
                </span>
                {c.name}
                <ChevronRight size={13} style={{ marginLeft: "auto" }} />
              </button>
              {page === "Client" &&
                clientId === c.id &&
                (
                  [
                    "Overview",
                    "Strategy & plan",
                    "Campaigns",
                    "Projects",
                    "Content",
                  ] as const
                ).map((t) => (
                  <button
                    key={t}
                    className={"nav child " + (tab === t ? "active" : "")}
                    onClick={() => {
                      setTab(t);
                      setDetail(null);
                      setStatus("All statuses");
                      setView("Table");
                    }}
                  >
                    {t}
                  </button>
                ))}
            </div>
          ))}
        </nav>
        <nav className="nav-group" aria-label="Settings">
          <span className="nav-label">Management</span>
          <button
            className={"nav " + (page === "Plans & usage" ? "active" : "")}
            onClick={() => navigate("Plans & usage")}
          >
            <Settings size={17} />
            Plans & usage
          </button>
          <button
            className={"nav " + (page === "System Explorer" ? "active" : "")}
            onClick={() => navigate("System Explorer")}
          >
            <Workflow size={17} />
            System Explorer
          </button>
        </nav>
        <div className="sidebar-bottom">
          <button
            className="plan-link"
            onClick={() => navigate("Plans & usage")}
          >
            <div className="spread">
              <strong>Basic plan</strong>
              <ArrowUpRight size={15} />
            </div>
            <p className="small muted">Sample workspace · active projects</p>
            <Quota used={usage.projects} limit={current.projects} />
          </button>
          <div className="sub">Portfolio preview · fictional sample data</div>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <label className="search">
            <Search size={17} />
            <input
              aria-label="Search sample content"
              placeholder="Search content, projects, or clients…"
              value={query}
              onChange={(e) => {
                if (!["All content", "Approvals", "Calendar"].includes(page)) {
                  navigate("All content");
                }
                setQuery(e.target.value);
              }}
            />
          </label>
          <div className="profile">
            <span className="preview-label">Preview</span>
            <span className="avatar">BA</span>
            <span className="profile-name">
              <strong>Demo owner</strong>
              <span className="sub" style={{ display: "block" }}>
                Sample persona
              </span>
            </span>
          </div>
        </header>
        <div className="body">
          <p className="crumb">
            Workspace{" "}
            {page === "Client"
              ? "/ Clients / " + selectedClient.name
              : "/ " + page}
          </p>
          {page === "Home" && (
            <>
              <div className="heading">
                <div>
                  <h1>Agency overview</h1>
                  <p className="muted">
                    See what needs attention across your clients.
                  </p>
                </div>
                <span className="badge accent">December 2026</span>
              </div>
              <div className="metric-grid">
                {[
                  {
                    label: "Clients shown",
                    value: clients.length,
                    Icon: Building2,
                  },
                  {
                    label: "Active projects",
                    value: usage.projects,
                    Icon: Folder,
                  },
                  {
                    label: "In review",
                    value: items.filter((r) => r.status === "In review").length,
                    Icon: Clock,
                  },
                  { label: "Content shown", value: items.length, Icon: Files },
                ].map((m) => (
                  <article className="card metric" key={m.label}>
                    <div className="spread muted">
                      <span>{m.label}</span>
                      <m.Icon size={17} />
                    </div>
                    <strong>{m.value}</strong>
                    <span className="small muted">Demo data</span>
                  </article>
                ))}
              </div>
              <div className="section-header">
                <h2>Client workspaces</h2>
              </div>
              <div className="client-grid">
                {clients.map((c) => (
                  <button
                    className="card client-card"
                    key={c.id}
                    onClick={() => selectClient(c.id)}
                  >
                    <span
                      className="client-logo"
                      style={{ background: c.color + "66" }}
                    >
                      {c.initials}
                    </span>
                    <span>
                      <h3>{c.name}</h3>
                      <p className="muted small">
                        {c.sector} · {c.campaigns.length} sample campaigns
                      </p>
                    </span>
                    <ChevronRight size={16} style={{ marginLeft: "auto" }} />
                  </button>
                ))}
              </div>
              <div className="section-header">
                <h2>Content awaiting review</h2>
                <button
                  className="outline"
                  onClick={() => navigate("Approvals")}
                >
                  View approvals <ChevronRight size={14} />
                </button>
              </div>
              <ContentRows
                rows={items.filter((r) => r.status === "In review")}
                onSelect={setDetail}
                view="Table"
              />
              <div className="section-header">
                <h2>Content library</h2>
                <button
                  className="outline"
                  onClick={() => navigate("All content")}
                >
                  View all content <ChevronRight size={14} />
                </button>
              </div>
              <ContentRows
                rows={items.slice(0, 3)}
                onSelect={setDetail}
                view="Table"
              />
            </>
          )}
          {page === "Client" && (
            <>
              <div className="client-hero">
                <span className="client-logo">{selectedClient.initials}</span>
                <div>
                  <h1>{selectedClient.name}</h1>
                  <p>{selectedClient.tagline}</p>
                  <span className="sub">
                    {selectedClient.sector} · Fictional client
                  </span>
                </div>
              </div>
              <div className="tabs">
                {(
                  [
                    "Overview",
                    "Strategy & plan",
                    "Campaigns",
                    "Projects",
                    "Content",
                  ] as const
                ).map((t) => (
                  <button
                    className={tab === t ? "selected" : ""}
                    key={t}
                    onClick={() => {
                      setTab(t);
                      setDetail(null);
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
              {tab === "Overview" && (
                <>
                  <div className="strategy-grid">
                    <article className="card">
                      <Target size={20} />
                      <h3>Strategy at a glance</h3>
                      <p>{selectedClient.goal}</p>
                      <button
                        className="outline small"
                        style={{ marginTop: 12 }}
                        onClick={() => setTab("Strategy & plan")}
                      >
                        View strategy <ArrowUpRight size={14} />
                      </button>
                    </article>
                    <article className="card">
                      <Folder size={20} />
                      <h3>Campaigns</h3>
                      <p>{selectedClient.campaigns.length} sample campaigns</p>
                    </article>
                    <article className="card">
                      <ChartNoAxesColumnIncreasing size={20} />
                      <h3>Content</h3>
                      <p>
                        {items.filter((r) => r.client === clientId).length}{" "}
                        sample items
                      </p>
                    </article>
                  </div>
                  <Strategy client={selectedClient} />
                </>
              )}
              {tab === "Strategy & plan" && (
                <Strategy client={selectedClient} />
              )}
              {tab === "Campaigns" && (
                <>
                  <h2>Campaigns</h2>
                  <div className="client-grid">
                    {selectedClient.campaigns.map((c) => (
                      <article className="card" key={c}>
                        <Folder size={20} />
                        <h3 style={{ marginTop: 10 }}>{c}</h3>
                        <p className="muted small">Q4 · Sample campaign</p>
                        <button
                          className="outline small"
                          style={{ marginTop: 12 }}
                          onClick={() => setTab("Projects")}
                        >
                          View projects
                        </button>
                      </article>
                    ))}
                  </div>
                </>
              )}
              {tab === "Projects" && (
                <>
                  <h2>Projects</h2>
                  <div className="table-wrap">
                    <table className="data">
                      <thead>
                        <tr>
                          <th>Project</th>
                          <th>Campaign</th>
                          <th>Format</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items
                          .filter((r) => r.client === clientId)
                          .map((r) => (
                            <tr key={r.id}>
                              <td>
                                <button
                                  className="table-btn"
                                  onClick={() => setDetail(r)}
                                >
                                  {r.project}
                                </button>
                              </td>
                              <td>{r.campaign}</td>
                              <td>{r.format}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
              {tab === "Content" && (
                <>
                  <h2>Client content plan</h2>
                  <ContentRows
                    rows={filtered}
                    onSelect={setDetail}
                    view="Table"
                  />
                </>
              )}
            </>
          )}
          {["All content", "Approvals", "Calendar"].includes(page) && (
            <>
              <div className="heading">
                <div>
                  <h1>{page}</h1>
                  <p className="muted">
                    {page === "Approvals"
                      ? "Review queue across all clients · read-only sample"
                      : page === "Calendar"
                        ? "Content due dates across clients"
                        : "Manage content across all clients and projects."}
                  </p>
                </div>
              </div>
              <div className="tabs">
                {(
                  [
                    { label: "Table", Icon: List },
                    { label: "Board", Icon: Columns3 },
                    { label: "Calendar", Icon: CalendarDays },
                  ] as const
                ).map(({ label, Icon }) => (
                  <button
                    key={label}
                    className={view === label ? "selected" : ""}
                    onClick={() => setView(label)}
                  >
                    <span className="label-row">
                      <Icon size={16} />
                      {label}
                    </span>
                  </button>
                ))}
              </div>
              <div className="toolbar">
                <select
                  aria-label="Filter client"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  <option>All clients</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option>All statuses</option>
                  {statuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <span className="muted small">{filtered.length} items</span>
              </div>
              <ContentRows rows={filtered} onSelect={setDetail} view={view} />
            </>
          )}
          {page === "Plans & usage" && <PlanPage />}
          {page === "System Explorer" && <Explorer />}
        </div>
      </main>
      {detail && (
        <aside
          className="details"
          role="complementary"
          aria-label="Content details"
        >
          <div className="detail-header">
            <span className="muted small">Content detail</span>
            <button
              className="icon-btn"
              aria-label="Close content details"
              onClick={() => setDetail(null)}
            >
              <X size={20} />
            </button>
          </div>
          <FileText
            size={30}
            style={{ color: "var(--accent)", marginBottom: 12 }}
          />
          <h1 style={{ fontSize: 25 }}>{detail.title}</h1>
          <Status status={detail.status} />
          <dl className="properties">
            {[
              ["Client", clientName(detail.client)],
              ["Campaign", detail.campaign],
              ["Project", detail.project],
              ["Format", detail.format],
              ["Channel", detail.channel],
              ["Due", detail.due],
              ["Owner", detail.owner],
            ].map(([k, v]) => (
              <div key={k} style={{ display: "contents" }}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <article className="card">
            <h3>Content brief</h3>
            <p>{detail.brief}</p>
          </article>
          <p className="small muted" style={{ marginTop: 17 }}>
            Sample content. Editing, review decisions and version history are
            not connected in this foundation.
          </p>
        </aside>
      )}
    </div>
  );
}
