"use client";

import { useEffect, useRef, useState } from "react";
import AgencyHome from "./AgencyHome";
import ClientDashboard, { clientTabs, type ClientTab } from "./ClientDashboard";
import { Explorer, PlanPage } from "./SubscriptionPages";
import {
  ContentCollection,
  ContentDetails,
  clientName,
  type ContentView,
} from "./WorkspaceContent";
import { PageHeader, Portrait, Quota, StatusPill } from "./WorkspaceUI";
import { getCampaigns } from "../../lib/demo/client-dashboard";
import {
  ArrowUpRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Crown,
  Files,
  FileText,
  Folder,
  House,
  Search,
  Settings,
  Sparkle,
  Target,
  Workflow,
} from "lucide-react";
import { plans } from "../../lib/entitlements/catalogue";
import {
  clients,
  items,
  usage,
  type ContentItem,
  type ClientId,
} from "../../lib/demo/fixtures";

type Page =
  | "Home"
  | "All content"
  | "Approvals"
  | "Calendar"
  | "Client"
  | "Plans & usage"
  | "System Explorer";
const current = plans[1];
const contentPages = {
  "All content": {
    icon: Files,
    title: "Content library",
    description: "Browse content across clients, campaigns and projects.",
  },
  Approvals: {
    icon: CheckCircle2,
    title: "Review queue",
    description: "Review content statuses and open briefs across your clients.",
  },
  Calendar: {
    icon: CalendarDays,
    title: "Content schedule",
    description: "Track upcoming content deadlines across the workspace.",
  },
};

export default function Workspace() {
  const searchInput = useRef<HTMLInputElement>(null);
  const [page, setPage] = useState<Page>("Home");
  const [clientId, setClientId] = useState<ClientId>("lumi");
  const [tab, setTab] = useState<ClientTab>("Overview");
  const [campaignName, setCampaignName] = useState<string | null>(null);
  const [view, setView] = useState<ContentView>("Table");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All clients");
  const [status, setStatus] = useState("All statuses");
  const [detail, setDetail] = useState<ContentItem | null>(null);
  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, [page, clientId, tab]);
  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInput.current?.focus();
      }
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);
  const selectedClient = clients.find((c) => c.id === clientId)!;
  const onClientPage = page === "Client";
  const onStrategy = onClientPage && tab === "Strategy & plan";
  const isContentPage =
    page === "All content" || page === "Approvals" || page === "Calendar";
  const reviewCount = items.filter(
    (item) => item.status === "In review",
  ).length;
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
    setCampaignName(
      getCampaigns(clients.find((client) => client.id === id)!)[0].name,
    );
    setTab(next);
  };
  const selectTab = (next: ClientTab) => {
    setTab(next);
    setDetail(null);
    setStatus("All statuses");
    setView("Table");
  };
  const searchContent = (value: string) => {
    if (!isContentPage) {
      navigate("All content");
    }
    setQuery(value);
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
  const collectionProps = {
    rows: filtered,
    onSelect: setDetail,
    view,
    onView: setView,
    status,
    onStatus: setStatus,
  };
  const navs = [
    { label: "Home", Icon: House },
    { label: "All content", Icon: Files },
    { label: "Approvals", Icon: CheckCircle2 },
    { label: "Calendar", Icon: CalendarDays },
  ] as const;
  return (
    <div
      className={`shell workspace-shell${onClientPage ? " client-shell" : ""}${onStrategy ? " strategy-shell" : ""}`}
    >
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <Sparkle size={24} strokeWidth={1.7} />
          </span>
          ApproveFlow
        </div>
        <div className="workspace-name">
          <div className="avatar agency-avatar">A</div>
          <div>
            Studio Agency<div className="sub">Agency Workspace</div>
          </div>
        </div>
        {!onStrategy && (
          <button
            className="search sidebar-search"
            onClick={() => searchInput.current?.focus()}
          >
            <Search size={14} />
            <span>Search</span>
            <kbd aria-hidden="true">⌘ K</kbd>
          </button>
        )}
        <nav className="nav-group" aria-label="Workspace navigation">
          {navs.map(({ label, Icon }) => (
            <button
              className={"nav " + (page === label ? "active" : "")}
              key={label}
              aria-current={page === label ? "page" : undefined}
              onClick={() => navigate(label)}
            >
              <Icon size={17} />
              {label}
              {label === "Approvals" && (
                <span className="count">{reviewCount}</span>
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
                {onClientPage && clientId === c.id ? (
                  <ChevronDown className="client-nav-chevron" size={13} />
                ) : (
                  <ChevronRight className="client-nav-chevron" size={13} />
                )}
              </button>
              {onClientPage &&
                clientId === c.id &&
                (onStrategy ? (
                  clientTabs.map((name) => {
                    const Icon =
                      name === "Overview"
                        ? House
                        : name === "Strategy & plan"
                          ? Target
                          : name === "Campaigns"
                            ? Workflow
                            : name === "Projects"
                              ? Folder
                              : FileText;
                    return (
                      <button
                        key={name}
                        className={`nav child${tab === name ? " active" : ""}`}
                        onClick={() => selectTab(name)}
                      >
                        <Icon size={15} />
                        {name === "Strategy & plan" ? "Strategy & Plan" : name}
                      </button>
                    );
                  })
                ) : (
                  <div className="client-subnav">
                    {getCampaigns(c)
                      .slice(0, 2)
                      .map((campaign) => (
                        <button
                          key={campaign.name}
                          className={`nav child${campaignName === campaign.name && tab === "Overview" ? " active" : ""}`}
                          onClick={() => {
                            setCampaignName(campaign.name);
                            selectTab("Overview");
                          }}
                        >
                          <Folder size={15} />
                          {campaign.name}
                        </button>
                      ))}
                  </div>
                ))}
            </div>
          ))}
        </nav>
        <nav className="nav-group" aria-label="Settings">
          <span className="nav-label">Workspace</span>
          {onClientPage && !onStrategy && (
            <button
              className="nav"
              onClick={() => selectTab("Strategy & plan")}
            >
              <Target size={17} /> Plan & Strategy
            </button>
          )}
          <button
            className={"nav " + (page === "Plans & usage" ? "active" : "")}
            aria-current={page === "Plans & usage" ? "page" : undefined}
            onClick={() => navigate("Plans & usage")}
          >
            <Settings size={17} />
            Plans & usage
          </button>
          <button
            className={"nav " + (page === "System Explorer" ? "active" : "")}
            aria-current={page === "System Explorer" ? "page" : undefined}
            onClick={() => navigate("System Explorer")}
          >
            <Workflow size={17} />
            System Explorer
          </button>
        </nav>
        <div className="sidebar-bottom">
          <button
            className={`plan-link${onClientPage && !onStrategy ? " upgrade-card" : ""}`}
            onClick={() => navigate("Plans & usage")}
          >
            {onClientPage && !onStrategy ? (
              <>
                <strong>Upgrade to Pro</strong>
                <span>
                  Unlock advanced features
                  <br />
                  for your agency.
                </span>
                <span className="upgrade-card-action">
                  View plans <ArrowUpRight size={13} />
                </span>
              </>
            ) : (
              <>
                <div className="spread">
                  <strong>
                    <Crown size={15} /> {current.name} Plan
                  </strong>
                  <ArrowUpRight size={15} />
                </div>
                <p className="small muted">
                  Sample workspace · active projects
                </p>
                <Quota used={usage.projects} limit={current.projects} />
              </>
            )}
          </button>
          <div className="sub preview-caption">
            Portfolio preview · fictional sample data
          </div>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <label className="search">
            <Search size={17} />
            <input
              ref={searchInput}
              aria-label="Search sample content"
              placeholder={
                onStrategy
                  ? "Search content, projects, or clients…"
                  : "Search across workspace…"
              }
              value={query}
              onChange={(e) => searchContent(e.target.value)}
            />
          </label>
          <div className="profile">
            <button
              className="icon-btn notification-button"
              aria-label="Open approvals"
              onClick={() => navigate("Approvals")}
            >
              <Bell size={19} />
              <i />
            </button>
            <Portrait />
            <span className="profile-name">
              <strong>Mai Nguyen</strong>
              <span className="sub">Demo owner</span>
            </span>
          </div>
        </header>
        {onClientPage ? (
          <ClientDashboard
            key={selectedClient.id}
            client={selectedClient}
            tab={tab}
            campaignName={campaignName}
            content={items.filter((item) => item.client === clientId)}
            plan={current}
            onTab={selectTab}
            onCampaign={setCampaignName}
            onContent={setDetail}
            onPlans={() => navigate("Plans & usage")}
            onCalendar={() => navigate("Calendar")}
            onBack={() => navigate("Home")}
          >
            <ContentCollection
              title="Client content plan"
              {...collectionProps}
            />
          </ClientDashboard>
        ) : (
          <div className="workspace-body">
            {page === "Home" && (
              <AgencyHome
                onClient={selectClient}
                onContent={setDetail}
                onNavigate={navigate}
              />
            )}
            {isContentPage && (
              <div className="workspace-stack">
                <PageHeader
                  icon={contentPages[page].icon}
                  title={page}
                  description={contentPages[page].description}
                >
                  {page === "Calendar" && (
                    <span className="client-badge sand">December 2026</span>
                  )}
                  {page === "Approvals" && (
                    <StatusPill tone="amber">
                      {reviewCount} in review
                    </StatusPill>
                  )}
                </PageHeader>
                <ContentCollection
                  title={contentPages[page].title}
                  {...collectionProps}
                  clientFilter={{ value: filter, onChange: setFilter }}
                />
              </div>
            )}
            {page === "Plans & usage" && <PlanPage current={current} />}
            {page === "System Explorer" && <Explorer />}
          </div>
        )}
      </main>
      {detail && (
        <ContentDetails item={detail} onClose={() => setDetail(null)} />
      )}
    </div>
  );
}
