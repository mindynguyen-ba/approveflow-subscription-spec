"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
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
import { Action, PageHeader, StatusPill } from "./WorkspaceUI";
import { SupportLayout } from "./Support";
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
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Files,
  FileText,
  Folder,
  House,
  Menu,
  Settings2,
  Sparkle,
  Target,
  Workflow,
  X,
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
  type ContentItem,
  type ClientId,
} from "../../lib/demo/fixtures";

const contentPages = {
  "All content": {
    title: "Content library",
    description: "Browse content across clients, campaigns and projects.",
  },
  Approvals: {
    title: "Review queue",
    description: "Review content statuses and open briefs across your clients.",
  },
  Calendar: {
    title: "Content schedule",
    description: "Track upcoming content deadlines across the workspace.",
  },
};

export default function Workspace({
  initialRoute = homeRoute,
  billingEnabled = false,
  readOnly = false,
  billingWorkspace = "studio-agency",
}: {
  initialRoute?: WorkspaceRoute;
  billingEnabled?: boolean;
  readOnly?: boolean;
  billingWorkspace?: string;
}) {
  const searchInput = useRef<HTMLInputElement>(null);
  const brandButton = useRef<HTMLButtonElement>(null);
  const mobileNavButton = useRef<HTMLButtonElement>(null);
  const [workspaceMenu, setWorkspaceMenu] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const closeMobileNav = useCallback(() => {
    setMobileNavOpen(false);
    setWorkspaceMenu(false);
  }, []);
  const { workspace, updateWorkspace, storageError } = useDemoWorkspace(readOnly);
  const { content: items, projects, guests } = workspace;
  const [billing, setBilling] = useState<BillingConnection>({
    state: billingEnabled ? "loading" : "preview",
  });
  const billingRefresh = useRef(0);
  const sessionExpired = useCallback(() => {
    billingRefresh.current++;
    setBilling({ state: "sign-in" });
  }, []);
  const refreshBilling = useCallback(
    (signal?: AbortSignal) => {
      if (!billingEnabled) return;
      const generation = ++billingRefresh.current;
      void billingRequest<SubscriptionContext>(
        `/workspaces/${billingWorkspace}/subscription-context`,
        { signal },
      )
        .then((context) => {
          if (!signal?.aborted && generation === billingRefresh.current)
            setBilling({ state: "ready", context });
        })
        .catch((error) => {
          if (signal?.aborted || generation !== billingRefresh.current) return;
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
    [billingEnabled, billingWorkspace],
  );
  useEffect(() => {
    if (!billingEnabled) return;
    const controller = new AbortController();
    refreshBilling(controller.signal);
    const recheck = () => refreshBilling(controller.signal);
    window.addEventListener("focus", recheck);
    window.addEventListener("approveflow:billing-session-expired", sessionExpired);
    return () => {
      controller.abort();
      window.removeEventListener("focus", recheck);
      window.removeEventListener("approveflow:billing-session-expired", sessionExpired);
    };
  }, [billingEnabled, refreshBilling, sessionExpired]);
  const context = billing.state === "ready" ? billing.context : null;
  const current =
    plans.find((plan) => plan.code === context?.current_plan_id) ?? plans[1];
  const [route, setRoute] = useState<WorkspaceRoute>(initialRoute);
  const activeRoute = useRef(initialRoute);
  const historyIndex = useRef(0);
  const afterHistoryRestore = useRef<(() => void) | null>(null);
  const { page } = route;
  const clientId = route.page === "Client" ? route.client : "lumi";
  const tab = route.page === "Client" ? route.tab : "Overview";
  const campaignName = route.page === "Client" ? route.campaign ?? null : null;
  const [view, setView] = useState<ContentView>(
    initialRoute.page === "Calendar" ? "Calendar" : "Table",
  );
  const [filters, setFilters] = useState(emptyFilters);
  const [detail, setDetail] = useState<ContentItem | null>(null);
  const [project, setProject] = useState<DemoProject | null>(null);
  const [editor, setEditor] = useState<RecordEditor | null>(null);
  const [editingStrategy, setEditingStrategy] = useState(false);
  const dirtyForm = useRef<(() => boolean) | null>(null);
  const [discardAction, setDiscardAction] = useState<(() => void) | null>(null);
  const requestChange = useCallback((action: () => void) => {
    if (dirtyForm.current?.()) setDiscardAction(() => action);
    else action();
  }, []);
  useEffect(() => {
    function protectDraft(event: BeforeUnloadEvent) {
      if (!dirtyForm.current?.()) return;
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", protectDraft);
    return () => window.removeEventListener("beforeunload", protectDraft);
  }, []);
  const applyRoute = useCallback((next: WorkspaceRoute) => {
    activeRoute.current = next;
    setRoute(next);
    setFilters(emptyFilters);
    setView(next.page === "Calendar" ? "Calendar" : "Table");
    setDetail(null);
    setProject(null);
    setEditor(null);
    setEditingStrategy(false);
    closeMobileNav();
  }, [closeMobileNav]);
  useEffect(() => {
    historyIndex.current = window.history.state?.approveflowIndex ?? 0;
    window.history.replaceState({ ...window.history.state, approveflowIndex: historyIndex.current }, "");
    const restore = (event: PopStateEvent) => {
      if (afterHistoryRestore.current) {
        const retry = afterHistoryRestore.current;
        afterHistoryRestore.current = null;
        requestChange(retry);
        return;
      }
      const next = routeFromPath(window.location.pathname);
      if (!next) return;
      const index: number | undefined = event.state?.approveflowIndex;
      if (!dirtyForm.current?.()) {
        historyIndex.current = index ?? historyIndex.current;
        applyRoute(next);
        return;
      }
      if (index !== undefined && index !== historyIndex.current) {
        const delta = index - historyIndex.current;
        afterHistoryRestore.current = () => {
          dirtyForm.current = null;
          window.history.go(delta);
        };
        window.history.go(-delta);
        return;
      }
      window.history.replaceState(window.history.state, "", workspacePath(activeRoute.current));
      requestChange(() => {
        window.history.replaceState(window.history.state, "", workspacePath(next));
        applyRoute(next);
      });
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [applyRoute, requestChange]);
  const viewPath = route.page === "Client" ? workspacePath({ ...route, campaign: undefined }) : workspacePath(route);
  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, [viewPath]);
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
  const goTo = (next: WorkspaceRoute, after?: () => void) =>
    requestChange(() => {
      const path = workspacePath(next);
      if (window.location.pathname !== path)
        window.history.pushState({ approveflowIndex: ++historyIndex.current }, "", path);
      applyRoute(next);
      after?.();
    });
  const navigate = (next: Exclude<WorkspaceRoute["page"], "Client">) =>
    goTo({ page: next });
  const selectClient = (id: ClientId, next: ClientTab = "Overview") => {
    goTo({ page: "Client", client: id, tab: next });
  };
  const selectTab = (next: ClientTab) => {
    goTo({ page: "Client", client: clientId, tab: next });
  };
  const selectCampaign = (id: ClientId, name: string | null) => {
    const client = clients.find(({ id: candidate }) => candidate === id);
    if (!client || (name && !getCampaigns(client).some(({ name: candidate }) => candidate === name))) return;
    goTo({ page: "Client", client: id, tab: "Campaigns", campaign: name ?? undefined });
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
    { page: "Home", label: "Overview", Icon: House },
    { page: "Approvals", label: "Approvals", Icon: CheckCircle2 },
    { page: "All content", label: "Content", Icon: FileText },
    { page: "Calendar", label: "Calendar", Icon: CalendarDays },
  ] as const;
  const isEditing = Boolean(editor || editingStrategy);
  const sidebarContent = (
    <>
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
              <button className="workspace-sidebar-toggle" type="button" onClick={() => {
                setSidebarCollapsed((previous) => !previous);
                setWorkspaceMenu(false);
                brandButton.current?.focus();
              }}>
                {sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              </button>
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
            Studio Agency<div className="sub">{context ? "Agency workspace" : "Portfolio preview"}</div>
          </div>
        </div>
        <nav className="nav-group" aria-label="Workspace navigation">
          <span className="nav-label">Work</span>
          {navs.map(({ page: destination, label, Icon }) => (
            <button
              className={"nav " + (page === destination ? "active" : "")}
              key={label}
              aria-label={label}
              title={label}
              aria-current={page === destination ? "page" : undefined}
              onClick={() => navigate(destination)}
            >
              <Icon size={17} />
              {label}
              {label === "Approvals" && (
                <span className="count">{queue.length}</span>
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
                aria-label={c.name}
                title={c.name}
                aria-current={onClientPage && clientId === c.id && tab === "Overview" ? "page" : undefined}
                onClick={() => selectClient(c.id)}
              >
                <span
                  className="avatar"
                  style={{
                    width: 21,
                    height: 21,
                    fontSize: 9,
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
              {onClientPage && clientId === c.id && (!sidebarCollapsed || mobileNavOpen) && (
                <div className="client-subnav" role="group" aria-label={c.name + " sections"}>
                  {clientTabs.map((name) => {
                    const Icon = {
                      Overview: House,
                      "Strategy & plan": Target,
                      Campaigns: Workflow,
                      Projects: Folder,
                      Content: FileText,
                    }[name];
                    return (
                      <button key={name} className={`nav child${tab === name ? " active" : ""}`}
                        aria-current={tab === name ? "page" : undefined}
                        onClick={() => selectTab(name)}>
                        <Icon size={15} />
                        {name === "Strategy & plan" ? "Strategy & Plan" : name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </nav>
        <nav className="nav-group" aria-label="Settings">
          <span className="nav-label">Workspace</span>
          <button type="button" className={"nav " + (page === "Files" ? "active" : "")}
            aria-label="Files" title="Files" aria-current={page === "Files" ? "page" : undefined}
            onClick={() => navigate("Files")}><Files size={17} aria-hidden="true" /> Files</button>
          <button
            className={"nav " + (page === "Plans & usage" ? "active" : "")}
            aria-label="Plans & usage"
            title="Plans & usage"
            aria-current={page === "Plans & usage" ? "page" : undefined}
            onClick={() => navigate("Plans & usage")}
          >
            <CreditCard size={17} />
            Plans & usage
          </button>
        </nav>
    </>
  );
  return (
    <SupportLayout disabled={readOnly} billingState={billing.state} editorOpen={isEditing} onSignIn={() => navigate("Plans & usage")}
      onSessionExpired={sessionExpired}>
    {(supportLauncher, supportOpen) => (
    <div
      data-showcase={readOnly || undefined}
      className={`shell workspace-shell${onClientPage ? " client-shell" : ""}${onStrategy ? " strategy-shell" : ""}${sidebarCollapsed ? " sidebar-collapsed" : ""}`}
    >
      {mobileNavOpen ? (
        <MobileWorkspaceNavigation trigger={mobileNavButton} onClose={closeMobileNav}>
          {sidebarContent}
        </MobileWorkspaceNavigation>
      ) : (
        <aside className="sidebar" data-collapsed={sidebarCollapsed || undefined} inert={isEditing || undefined}>
          {sidebarContent}
        </aside>
      )}
      <main className="main" inert={isEditing || undefined}>
        <header className="topbar">
          <button
            ref={mobileNavButton}
            className="icon-btn workspace-mobile-nav-trigger"
            type="button"
            aria-label="Open navigation"
            aria-haspopup="dialog"
            aria-expanded={mobileNavOpen}
            aria-controls={mobileNavOpen ? "workspace-mobile-navigation" : undefined}
            onClick={() => setMobileNavOpen(true)}
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <GlobalSearch
            input={searchInput}
            items={items}
            projects={projects}
            onClient={selectClient}
            onCampaign={selectCampaign}
            onProject={(id, found) => {
              goTo({ page: "Client", client: id, tab: "Projects" }, () => selectProject(found));
            }}
            onContent={(item) => {
              goTo({ page: "Client", client: item.client, tab: "Content" }, () => selectContent(item));
            }}
          />
          <div className="profile">
            {supportLauncher}
            <span className="workspace-access-status" role="status">
              {context ? "Workspace session" :
                billing.state === "loading" ? "Checking session…" :
                billing.state === "error" ? "Session unverified" :
                billing.state === "forbidden" ? "Billing restricted" :
                  readOnly ? "Read-only showcase" : "Portfolio preview"}
            </span>
            {billing.state === "sign-in" && page !== "Plans & usage" && (
              <button className="dashboard-action workspace-signin" type="button"
                onClick={() => navigate("Plans & usage")}>Sign in</button>
            )}
          </div>
        </header>
        {storageError && <p role="alert" className="workspace-storage-error">Workspace changes could not be saved in this browser.</p>}
        {onClientPage ? (
          <ClientDashboard
            key={selectedClient.id}
            client={selectedClient}
            tab={tab}
            campaignName={campaignName}
            showDetails={!isEditing && !supportOpen && !detail && !project}
            content={clientContent}
            projects={clientProjects.map(projectView)}
            plan={current}
            onTab={selectTab}
            onCampaign={(name) => selectCampaign(clientId, name)}
            onContent={selectContent}
            onProject={(next) => {
              const found = clientProjects.find(({ name }) => name === next.name);
              if (found) selectProject(found);
            }}
            onAddProject={readOnly ? undefined : () => setEditor({ kind: "project", client: clientId })}
            strategyFields={workspace.strategy?.[clientId]}
            onEditStrategy={readOnly ? undefined : () => setEditingStrategy(true)}
            onPlans={() => navigate("Plans & usage")}
            onCalendar={() => navigate("Calendar")}
            onBack={() => navigate("Home")}
          >
            <ContentCollection
              title="Client content plan"
              rows={clientContent}
              clientScoped
              onAdd={readOnly ? undefined : () => setEditor({ kind: "content", client: clientId })}
              {...collectionProps}
            />
          </ClientDashboard>
        ) : (
          <div className="workspace-body">
            {page === "Home" && (
              <AgencyHome onClient={selectClient} onContent={selectContent}
                onApprovals={() => navigate("Approvals")} items={items} reviewItems={queue}
                projectCount={projects.length} />
            )}
            {page === "Files" && <WorkspaceFiles readOnly={readOnly} />}
            {page === "Settings" && (
              <WorkspacePeople readOnly={readOnly} guests={guests} onSave={saveGuest} onRemove={(id) =>
                updateWorkspace((previous) => ({
                  ...previous, guests: previous.guests.filter((guest) => guest.id !== id),
                }))
              } />
            )}
            {isContentPage && (
              <div className="workspace-stack">
                <PageHeader
                  title={page === "All content" ? "Content" : page}
                  description={contentPages[page].description}
                >
                  {page === "Approvals" && (
                    <StatusPill tone="amber">
                      {queue.length} in queue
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
                  onAdd={!readOnly && page === "All content" ? () => setEditor({ kind: "content", client: clientId }) : undefined}
                />
              </div>
            )}
            {route.page === "Plans & usage" && (
              <PlanPage
                current={current}
                billing={billing}
                view={readOnly ? undefined : route.billing}
                readOnly={readOnly}
                onView={(billing) => goTo({ page: "Plans & usage", billing })}
                onRefresh={refreshBilling}
                onHome={() => navigate("Home")}
                onGuests={() => navigate("Settings")}
              />
            )}
          </div>
        )}
      </main>
      {!readOnly && editingStrategy && <WorkspaceStrategyEditor
        guard={dirtyForm}
        strategy={workspace.strategy?.[clientId] ?? selectedClient}
        onClose={() => requestChange(() => setEditingStrategy(false))}
        onSave={(strategy) => {
          updateWorkspace((previous) => ({ ...previous, strategy: { ...previous.strategy, [clientId]: strategy } }));
          setEditingStrategy(false);
        }}
      />}
      {!readOnly && editor && <WorkspaceRecordEditor guard={dirtyForm} editor={editor} projects={projects} onClose={() => requestChange(() => setEditor(null))} onContent={saveContent} onProject={saveProject} />}
      {!isEditing && !supportOpen && detail && (
        <ContentDetails
          key={detail.id}
          item={detail}
          readOnly={readOnly}
          onClose={() => setDetail(null)}
          onEdit={() => setEditor({ kind: "content", client: detail.client, record: detail })}
          onRemove={() => {
            updateWorkspace((previous) => ({ ...previous, content: previous.content.filter(({ id }) => id !== detail.id) }));
            setDetail(null);
          }}
          onCampaign={getCampaigns(clients.find(({ id }) => id === detail.client)!)
            .some(({ name }) => name === detail.campaign)
            ? () => selectCampaign(detail.client, detail.campaign)
            : undefined}
        />
      )}
      {!isEditing && !supportOpen && project && (
        <ProjectDetails
          key={project.id}
          id={project.id}
          project={projectView(project)}
          readOnly={readOnly}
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
      {discardAction && <DiscardDialog onKeep={() => setDiscardAction(null)} onDiscard={() => {
        setDiscardAction(null);
        discardAction();
      }} />}
    </div>
    )}
    </SupportLayout>
  );
}

function MobileWorkspaceNavigation({ trigger, onClose, children }: {
  trigger: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  children: ReactNode;
}) {
  const drawer = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const dialog = drawer.current;
    if (!dialog) return;
    dialog.showModal();
    close.current?.focus();
    const desktop = window.matchMedia("(width > 680px)");
    const closeOnDesktop = () => {
      if (desktop.matches) onClose();
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      dialog.close();
      trigger.current?.focus({ preventScroll: true });
    };
  }, [trigger, onClose]);

  return (
    <dialog
      ref={drawer}
      id="workspace-mobile-navigation"
      className="workspace-mobile-navigation"
      aria-labelledby="workspace-mobile-navigation-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="sidebar">
        <div className="workspace-mobile-nav-header">
          <h2 id="workspace-mobile-navigation-title">Navigation</h2>
          <button ref={close} className="icon-btn" type="button" aria-label="Close navigation" onClick={onClose}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

function DiscardDialog({ onKeep, onDiscard }: { onKeep: () => void; onDiscard: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const keep = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const element = dialog.current;
    const previous = document.activeElement;
    if (typeof element?.showModal === "function") element.showModal();
    else element?.setAttribute("open", "");
    keep.current?.focus();
    return () => {
      if (element?.open && typeof element.close === "function") element.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);
  return (
    <dialog ref={dialog} className="workspace-discard-dialog" aria-labelledby="discard-title"
      onCancel={(event) => { event.preventDefault(); onKeep(); }}>
      <h2 id="discard-title">Discard unsaved changes?</h2>
      <p>Your edits will be lost if you leave this form.</p>
      <div className="billing-actions">
        <button ref={keep} type="button" className="dashboard-action filled" onClick={onKeep}>Keep editing</button>
        <Action onClick={onDiscard}>Discard changes</Action>
      </div>
    </dialog>
  );
}
