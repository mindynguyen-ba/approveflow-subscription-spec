"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import AgencyHome from "./AgencyHome";
import ClientDashboard, { ProjectDetails } from "./ClientDashboard";
import { GlobalSearch } from "./GlobalSearch";
import { PlanPage } from "./SubscriptionPages";
import { WorkspaceFiles } from "./WorkspaceFiles";
import { WorkspacePeople } from "./WorkspacePeople";
import { WorkspaceRecordEditor, WorkspaceStrategyEditor, type RecordEditor } from "./WorkspaceRecordEditor";
import {
  ContentCollection,
  ContentDetails,
  emptyFilters,
  type ContentView,
} from "./WorkspaceContent";
import { PageHeader, Portrait, Quota, StatusPill } from "./WorkspaceUI";
import {
  getCampaigns,
  type DashboardProject,
} from "../../lib/demo/client-dashboard";
import { useDemoWorkspace, type DemoGuest, type DemoProject } from "../../lib/demo/workspace-demo";
import {
  clientTabs,
  homeRoute,
  routeFromPath,
  workspacePath,
  type ClientTab,
  type WorkspaceRoute,
} from "../../lib/workspace-routes";
import {
  ArrowUpRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Crown,
  Files,
  FileText,
  Folder,
  House,
  Search,
  Settings2,
  Sparkle,
  Target,
  Workflow,
} from "lucide-react";
import { plans } from "../../lib/entitlements/catalogue";
import {
  billingRequest,
  BillingResponseError,
  type BillingConnection,
} from "../../lib/billing-client";
import type { SubscriptionContext } from "../../lib/billing-types";
import {
  clients,
  usage,
  type ContentItem,
  type ClientId,
} from "../../lib/demo/fixtures";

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

export default function Workspace({
  initialRoute = homeRoute,
  billingEnabled = false,
}: {
  initialRoute?: WorkspaceRoute;
  billingEnabled?: boolean;
}) {
  const searchInput = useRef<HTMLInputElement>(null);
  const brandButton = useRef<HTMLButtonElement>(null);
  const [workspaceMenu, setWorkspaceMenu] = useState(false);
  const { workspace, updateWorkspace, storageError } = useDemoWorkspace();
  const { content: items, projects, guests } = workspace;
  const [billing, setBilling] = useState<BillingConnection>({
    state: billingEnabled ? "loading" : "preview",
  });
  const refreshBilling = useCallback(
    (signal?: AbortSignal) => {
      if (!billingEnabled) return;
      void billingRequest<SubscriptionContext>(
        "/workspaces/studio-agency/subscription-context",
        { signal },
      )
        .then((context) => {
          if (!signal?.aborted) setBilling({ state: "ready", context });
        })
        .catch((error) => {
          if (signal?.aborted) return;
          const status =
            error instanceof BillingResponseError ? error.status : 0;
          setBilling({
            state:
              status === 401
                ? "sign-in"
                : status === 403
                  ? "forbidden"
                  : "error",
          });
        });
    },
    [billingEnabled],
  );
  useEffect(() => {
    const controller = new AbortController();
    refreshBilling(controller.signal);
    return () => controller.abort();
  }, [refreshBilling]);
  const context = billing.state === "ready" ? billing.context : null;
  const current =
    plans.find((plan) => plan.code === context?.current_plan_id) ?? plans[1];
  const [route, setRoute] = useState<WorkspaceRoute>(initialRoute);
  const { page } = route;
  const clientId = route.page === "Client" ? route.client : "lumi";
  const tab = route.page === "Client" ? route.tab : "Overview";
  const [campaignName, setCampaignName] = useState<string | null>(() =>
    initialRoute.page === "Client" && initialRoute.tab === "Overview"
      ? getCampaigns(clients.find(({ id }) => id === initialRoute.client)!)[0]
          .name
      : null,
  );
  const [view, setView] = useState<ContentView>(
    initialRoute.page === "Calendar" ? "Calendar" : "Table",
  );
  const [filters, setFilters] = useState(emptyFilters);
  const [detail, setDetail] = useState<ContentItem | null>(null);
  const [project, setProject] = useState<DemoProject | null>(null);
  const [editor, setEditor] = useState<RecordEditor | null>(null);
  const [editingStrategy, setEditingStrategy] = useState(false);
  const applyRoute = useCallback((next: WorkspaceRoute) => {
    setRoute(next);
    setFilters(emptyFilters);
    setView(next.page === "Calendar" ? "Calendar" : "Table");
    setDetail(null);
    setProject(null);
    setEditor(null);
    setEditingStrategy(false);
    setWorkspaceMenu(false);
    if (next.page === "Client" && next.tab === "Overview") {
      setCampaignName(
        getCampaigns(clients.find(({ id }) => id === next.client)!)[0].name,
      );
    }
  }, []);
  useEffect(() => {
    const restore = () => {
      const next = routeFromPath(window.location.pathname);
      if (next) applyRoute(next);
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [applyRoute]);
  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, [route]);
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
  const showUpgradeCard =
    onClientPage &&
    !onStrategy &&
    (billingEnabled ? Boolean(context?.can_upgrade) : current.code !== "TIER_PRO");
  const isContentPage =
    page === "All content" || page === "Approvals" || page === "Calendar";
  const reviewCount = items.filter(
    (item) => item.status === "In review",
  ).length;
  const goTo = (next: WorkspaceRoute) => {
    const path = workspacePath(next);
    if (window.location.pathname !== path)
      window.history.pushState(null, "", path);
    applyRoute(next);
  };
  const navigate = (next: Exclude<WorkspaceRoute["page"], "Client">) =>
    goTo({ page: next });
  const selectClient = (id: ClientId, next: ClientTab = "Overview") => {
    setCampaignName(null);
    goTo({ page: "Client", client: id, tab: next });
  };
  const selectTab = (next: ClientTab) => {
    goTo({ page: "Client", client: clientId, tab: next });
  };
  const selectContent = (item: ContentItem) => {
    setProject(null);
    setEditor(null);
    setDetail(item);
  };
  const selectProject = (next: DemoProject) => {
    setDetail(null);
    setEditor(null);
    setProject(next);
  };
  function saveProject(next: DemoProject) {
    updateWorkspace((previous) => {
      const old = previous.projects.find(({ id }) => id === next.id);
      return {
        ...previous,
        projects: old ? previous.projects.map((row) => row.id === next.id ? next : row) : [...previous.projects, next],
        content: old
          ? previous.content.map((item) =>
              item.client === old.client && item.project === old.name
                ? { ...item, project: next.name, campaign: next.campaign }
                : item,
            )
          : previous.content,
      };
    });
    selectProject(next);
  }
  function removeProject(removed: DemoProject) {
    updateWorkspace((previous) => ({
      ...previous,
      projects: previous.projects.filter(({ id }) => id !== removed.id),
      content: previous.content.map((item) =>
        item.client === removed.client && item.project === removed.name ? { ...item, project: "" } : item,
      ),
    }));
    setProject(null);
  }
  function saveContent(next: ContentItem) {
    updateWorkspace((previous) => ({
      ...previous,
      content: previous.content.some(({ id }) => id === next.id)
        ? previous.content.map((row) => row.id === next.id ? next : row)
        : [...previous.content, next],
    }));
    selectContent(next);
  }
  function saveGuest(next: DemoGuest) {
    updateWorkspace((previous) => ({
      ...previous,
      guests: previous.guests.some(({ id }) => id === next.id)
        ? previous.guests.map((row) => row.id === next.id ? next : row)
        : [...previous.guests, next],
    }));
  }
  const projectView = (record: DemoProject): DashboardProject => ({
    ...record,
    item: items.find((item) => item.client === record.client && item.project === record.name),
  });
  const clientProjects = projects.filter((row) => row.client === clientId);
  const clientContent = items.filter((item) => item.client === clientId);
  const queue = items.filter(
    ({ status }) => status === "In review" || status === "Changes requested",
  );
  const collectionProps = {
    onSelect: selectContent,
    view,
    onView: setView,
    filters,
    onFilters: setFilters,
    onOpenFilters: () => {
      setProject(null);
      setDetail(null);
      setEditor(null);
    },
  };
  const navs = [
    { label: "Home", Icon: House },
    { label: "All content", Icon: Files },
    { label: "Approvals", Icon: CheckCircle2 },
    { label: "Calendar", Icon: CalendarDays },
    { label: "Files", Icon: Files },
  ] as const;
  return (
    <div
      className={`shell workspace-shell${onClientPage ? " client-shell" : ""}${onStrategy ? " strategy-shell" : ""}`}
    >
      <aside className="sidebar">
        <div
          className="workspace-brand-wrap"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setWorkspaceMenu(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && workspaceMenu) {
              setWorkspaceMenu(false);
              brandButton.current?.focus();
            }
          }}
        >
          <button ref={brandButton} className="brand workspace-brand-button" type="button"
            aria-label="ApproveFlow workspace menu" aria-expanded={workspaceMenu}
            aria-controls={workspaceMenu ? "workspace-brand-menu" : undefined}
            onClick={() => setWorkspaceMenu((open) => !open)}>
            <span className="brand-mark"><Sparkle size={24} strokeWidth={1.7} /></span>
            ApproveFlow <ChevronDown size={13} />
          </button>
          {workspaceMenu && (
            <div className="dashboard-panel workspace-brand-menu" id="workspace-brand-menu">
              <button type="button" onClick={() => navigate("Settings")}><Settings2 size={16} /> Workspace settings</button>
              <button type="button" onClick={() => navigate("Plans & usage")}><CreditCard size={16} /> Plans & usage</button>
              <div>
                <span className="muted">Workspaces</span>
                <button type="button" onClick={() => navigate("Home")}><CheckCircle2 size={16} /> Studio Agency</button>
              </div>
            </div>
          )}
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
                (tab !== "Overview" ? (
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
                            selectTab("Overview");
                            setCampaignName(campaign.name);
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
          <button
            className={"nav " + (page === "Plans & usage" ? "active" : "")}
            aria-current={page === "Plans & usage" ? "page" : undefined}
            onClick={() => navigate("Plans & usage")}
          >
            <CreditCard size={17} />
            Plans & usage
          </button>
        </nav>
        <div className="sidebar-bottom">
          <button
            className={`plan-link${showUpgradeCard ? " upgrade-card" : ""}`}
            onClick={() => navigate("Plans & usage")}
          >
            {showUpgradeCard ? (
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
                  {context
                    ? "Workspace · active projects"
                    : "Sample workspace · active projects"}
                </p>
                {context && !context.usage ? (
                  <span className="small muted">Usage unavailable</span>
                ) : (
                  <Quota
                    used={context?.usage?.projects ?? usage.projects}
                    limit={current.projects}
                  />
                )}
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
          <GlobalSearch
            input={searchInput}
            items={items}
            projects={projects}
            onClient={selectClient}
            onProject={(id, found) => {
              selectClient(id, "Projects");
              selectProject(found);
            }}
            onContent={(item) => {
              selectClient(item.client, "Content");
              selectContent(item);
            }}
          />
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
        {storageError && <p role="alert" className="workspace-storage-error">Workspace changes could not be saved in this browser.</p>}
        {onClientPage ? (
          <ClientDashboard
            key={selectedClient.id}
            client={selectedClient}
            tab={tab}
            campaignName={campaignName}
            content={clientContent}
            projects={clientProjects.map(projectView)}
            plan={current}
            onTab={selectTab}
            onCampaign={setCampaignName}
            onContent={selectContent}
            onProject={(next) => {
              const found = clientProjects.find(({ name }) => name === next.name);
              if (found) selectProject(found);
            }}
            onAddProject={() => setEditor({ kind: "project", client: clientId })}
            strategyFields={workspace.strategy?.[clientId]}
            onEditStrategy={() => setEditingStrategy(true)}
            onPlans={() => navigate("Plans & usage")}
            onCalendar={() => navigate("Calendar")}
            onBack={() => navigate("Home")}
          >
            <ContentCollection
              title="Client content plan"
              rows={clientContent}
              clientScoped
              onAdd={() => setEditor({ kind: "content", client: clientId })}
              {...collectionProps}
            />
          </ClientDashboard>
        ) : (
          <div className="workspace-body">
            {page === "Home" && (
              <AgencyHome
                onClient={selectClient}
                onContent={selectContent}
                onNavigate={navigate}
                plan={current}
                items={items}
              />
            )}
            {page === "Files" && <WorkspaceFiles />}
            {page === "Settings" && (
              <WorkspacePeople guests={guests} onSave={saveGuest} onRemove={(id) =>
                updateWorkspace((previous) => ({
                  ...previous, guests: previous.guests.filter((guest) => guest.id !== id),
                }))
              } />
            )}
            {isContentPage && (
              <div className="workspace-stack">
                <PageHeader
                  icon={contentPages[page].icon}
                  title={page}
                  description={contentPages[page].description}
                >
                  {page === "Approvals" && (
                    <StatusPill tone="amber">
                      {reviewCount} in review
                    </StatusPill>
                  )}
                </PageHeader>
                {page === "Approvals" && (
                  <div className="workspace-metrics approvals-metrics">
                    {(
                      ["In review", "Changes requested", "Approved"] as const
                    ).map((state) => (
                      <article
                        key={state}
                        className="dashboard-panel workspace-metric"
                      >
                        <span>{state}</span>
                        <strong>
                          {
                            items.filter(({ status }) => status === state)
                              .length
                          }
                        </strong>
                      </article>
                    ))}
                  </div>
                )}
                <ContentCollection
                  key={page}
                  title={contentPages[page].title}
                  rows={page === "Approvals" ? queue : items}
                  mode={
                    page === "Calendar"
                      ? "calendar"
                      : page === "Approvals"
                        ? "approvals"
                        : "content"
                  }
                  {...collectionProps}
                  onAdd={page === "All content" ? () => setEditor({ kind: "content", client: clientId }) : undefined}
                />
              </div>
            )}
            {route.page === "Plans & usage" && (
              <PlanPage
                current={current}
                billing={billing}
                view={route.billing}
                onView={(billing) => goTo({ page: "Plans & usage", billing })}
                onRefresh={refreshBilling}
                onHome={() => navigate("Home")}
                onGuests={() => navigate("Settings")}
              />
            )}
          </div>
        )}
      </main>
      {editingStrategy && <WorkspaceStrategyEditor
        strategy={workspace.strategy?.[clientId] ?? selectedClient}
        onClose={() => setEditingStrategy(false)}
        onSave={(strategy) => {
          updateWorkspace((previous) => ({ ...previous, strategy: { ...previous.strategy, [clientId]: strategy } }));
          setEditingStrategy(false);
        }}
      />}
      {editor && <WorkspaceRecordEditor editor={editor} projects={projects} onClose={() => setEditor(null)} onContent={saveContent} onProject={saveProject} />}
      {!editor && detail && (
        <ContentDetails
          key={detail.id}
          item={detail}
          onClose={() => setDetail(null)}
          onEdit={() => setEditor({ kind: "content", client: detail.client, record: detail })}
          onRemove={() => {
            updateWorkspace((previous) => ({ ...previous, content: previous.content.filter(({ id }) => id !== detail.id) }));
            setDetail(null);
          }}
          onCampaign={() => {
            selectClient(detail.client, "Campaigns");
            setCampaignName(detail.campaign);
          }}
        />
      )}
      {!editor && project && (
        <ProjectDetails
          key={project.id}
          id={project.id}
          project={projectView(project)}
          client={selectedClient}
          onClose={() => setProject(null)}
          onEdit={() => setEditor({ kind: "project", client: project.client, record: project })}
          onRemove={() => removeProject(project)}
          onAddContent={() => setEditor({ kind: "content", client: project.client, project: project.name })}
          onContent={() => {
            selectTab("Content");
            setFilters({ ...emptyFilters, project: project.name });
          }}
        />
      )}
    </div>
  );
}
