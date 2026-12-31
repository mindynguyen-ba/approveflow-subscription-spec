"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CircleCheck,
  FileText,
  Folder,
  LayoutGrid,
  Lightbulb,
  List,
  Megaphone,
  NotebookPen,
  Plus,
  Target,
  Users,
  X,
  Zap,
} from "lucide-react";
import {
  Action,
  DetailPanel,
  PanelHeading,
  Portrait,
  RemoveAction,
  StatusPill,
} from "./WorkspaceUI";
import { clientTabs, workspacePath, type ClientTab } from "../../lib/workspace-routes";
import {
  type Client,
  type ClientId,
  type ContentItem,
} from "../../lib/demo/fixtures";
import {
  campaignArtwork,
  campaignPeriod,
  clientArtwork,
  getCampaigns,
  getRecordedCampaign,
  quarter,
  stakeholders,
  type Campaign,
  type DashboardProject,
} from "../../lib/demo/client-dashboard";
import { type Plan, vnd } from "../../lib/entitlements/catalogue";
import { WorkspaceFiles } from "./WorkspaceFiles";
import type { DemoStrategy } from "../../lib/demo/workspace-demo";

type Props = {
  client: Client;
  tab: ClientTab;
  campaignName: string | null;
  showDetails: boolean;
  content: ContentItem[];
  projects: DashboardProject[];
  plan: Plan;
  onTab: (tab: ClientTab) => void;
  onCampaign: (name: string | null) => void;
  onContent: (item: ContentItem) => void;
  onProject: (project: DashboardProject) => void;
  onAddProject?: () => void;
  strategyFields?: DemoStrategy;
  onEditStrategy?: () => void;
  onPlans: () => void;
  onCalendar: () => void;
  onBack: () => void;
  children: ReactNode;
};

type StrategyView = "Campaign Plan" | "Strategy Document";

const quarterLabel = new Intl.DateTimeFormat("en-US", {
  month: "short", year: "numeric", timeZone: "UTC",
}).formatRange(new Date(quarter.start), new Date(quarter.end));
const humanDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

function CampaignStatus({ status }: { status: Campaign["status"] }) {
  const tone =
    status === "On Track"
      ? "green"
      : status === "In Progress"
        ? "amber"
        : "gray";
  return <StatusPill tone={tone}>{status}</StatusPill>;
}

function Projects({
  clientId,
  projects,
  onSelect,
}: {
  clientId: ClientId;
  projects: DashboardProject[];
  onSelect: (project: DashboardProject) => void;
}) {
  const [filter, setFilter] = useState("All Projects");
  const [campaign, setCampaign] = useState("");
  const campaigns = Array.from(
    new Set(projects.map((project) => project.campaign)),
  );
  const scoped = projects.filter(
    (project) => !campaign || project.campaign === campaign,
  );
  const [view, setView] = useState<"list" | "grid">("list");
  const filters = [
    { label: "All Projects", rows: scoped },
    ...(["In Progress", "On Track", "Not Started"] as const).map((status) => ({
      label: status,
      rows: scoped.filter((project) => project.status === status),
    })),
  ];
  const visible =
    filters.find((entry) => entry.label === filter)?.rows ?? projects;
  return (
    <section className="dashboard-panel project-panel">
      <div className="dashboard-panel-head">
        <PanelHeading icon={Folder}>Projects</PanelHeading>
        <div className="dashboard-segment">
          <button
            aria-label="Project table"
            aria-pressed={view === "list"}
            onClick={() => setView("list")}
          >
            <List size={14} />
          </button>
          <button
            aria-label="Project cards"
            aria-pressed={view === "grid"}
            onClick={() => setView("grid")}
          >
            <LayoutGrid size={13} />
          </button>
        </div>
      </div>
      <div className="dashboard-tabs project-tabs" aria-label="Filter projects">
        {filters.map(({ label, rows }) => (
          <button
            key={label}
            aria-pressed={filter === label}
            onClick={() => setFilter(label)}
          >
            {label} <small>{rows.length}</small>
          </button>
        ))}
      </div>
      <div className="content-filters project-filter">
        <select
          aria-label="Filter project campaign"
          value={campaign}
          onChange={(event) => setCampaign(event.target.value)}
        >
          <option value="">All campaigns</option>
          {campaigns.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>
      {visible.length === 0 && (
        <p className="dashboard-empty">No projects in this view.</p>
      )}
      {view === "grid" && (
        <div className="project-tiles">
          {visible.map((project) => (
            <button
              key={project.name}
              className="dashboard-panel project-tile"
              onClick={() => onSelect(project)}
            >
              <Folder size={18} />
              <strong>{project.name}</strong>
              <span>{project.format}</span>
              <CampaignStatus status={project.status} />
            </button>
          ))}
        </div>
      )}
      {view === "list" && visible.length > 0 && (
        <div className="dashboard-table-wrap">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Campaign</th>
                <th>Format</th>
                <th>Timeline</th>
                <th>Status</th>
                <th>Owner</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((project) => (
                <tr key={project.name}>
                  <td>
                    <button
                      className="dashboard-row-link"
                      onClick={() => onSelect(project)}
                    >
                      <img
                        className="project-thumb"
                        src={campaignArtwork(clientId, project.campaign)}
                        alt=""
                      />
                      {project.name}
                    </button>
                  </td>
                  <td>{project.campaign}</td>
                  <td>{project.format}</td>
                  <td>{project.period}</td>
                  <td>
                    <CampaignStatus status={project.status} />
                  </td>
                  <td>
                    <Portrait index={project.portrait} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function ClientIdentity({
  client,
  cover,
  strategy,
}: {
  client: Client;
  cover: boolean;
  strategy: boolean;
}) {
  return (
    <header className={`dashboard-hero${cover ? " has-client-cover" : ""}`}>
      {cover && <img className="client-cover-art" src={clientArtwork[client.id]} alt="" />}
      <div className="dashboard-client-logo" aria-hidden="true">
        {client.id === "lumi" ? (
          <><span>LUMI</span><small>COSMETICS</small></>
        ) : client.initials}
      </div>
      <div className="dashboard-client-intro">
        <div className="dashboard-client-name">
          <h1>{client.name}</h1>
          {strategy && <StatusPill tone="green">Active</StatusPill>}
        </div>
        <p>{client.tagline}</p>
        {strategy && (
          <div className="client-metadata">
            <span><Users size={14} /> Client</span>
            <span><Folder size={14} /> {client.sector}</span>
            <span><CalendarDays size={14} /> Since Jan 2025</span>
          </div>
        )}
      </div>
    </header>
  );
}

function CampaignSummary({
  client,
  campaign,
  content,
  onCampaign,
}: {
  client: Client;
  campaign?: Campaign;
  content: ContentItem[];
  onCampaign: (campaign: Campaign) => void;
}) {
  if (!campaign) return <p className="brief-empty">No campaign is listed for this client.</p>;

  const recorded = getRecordedCampaign(client.id, campaign.name);
  const creative = content.find(
    (item) => item.client === client.id && item.campaign === campaign.name,
  );
  const artwork = campaignArtwork(client.id, campaign.name);
  const hasCampaignArtwork = artwork !== clientArtwork[client.id];
  return (
    <article className="campaign-summary" aria-label="Campaign summary">
      {hasCampaignArtwork && (
        <img className="campaign-summary-art" src={artwork} alt="" loading="lazy" />
      )}
      <div className="campaign-summary-copy">
        <h3>{campaign.name}</h3>
        {recorded ? (
          <>
            <p>{recorded.summary}</p>
            <div className="campaign-summary-meta">
              <span><CalendarDays size={14} aria-hidden="true" /> {campaignPeriod(recorded, true)}</span>
              <CampaignStatus status={recorded.status} />
            </div>
            {recorded.keyStrategy && <p><strong>Campaign strategy</strong> {recorded.keyStrategy}</p>}
          </>
        ) : (
          <>
            {creative && <p><strong>Creative brief</strong> {creative.brief}</p>}
            <p className="muted">Campaign dates and status are unavailable.</p>
          </>
        )}
        <a
          className="dashboard-text-button"
          href={workspacePath({ page: "Client", client: client.id, tab: "Campaigns", campaign: campaign.name })}
          onClick={(event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
            event.preventDefault();
            onCampaign(campaign);
          }}
        >
          Open campaign <ArrowRight size={13} aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}

function Overview({
  client,
  featuredCampaign,
  projects,
  content,
  strategyFields,
  onTab,
  onProject,
  onCampaign,
}: {
  client: Client;
  featuredCampaign?: Campaign;
  projects: DashboardProject[];
  content: ContentItem[];
  strategyFields?: DemoStrategy;
  onTab: Props["onTab"];
  onProject: (project: DashboardProject) => void;
  onCampaign: (campaign: Campaign) => void;
}) {
  const [briefTab, setBriefTab] = useState("Strategy");
  const briefTabs = [
    "Strategy",
    "Goals",
    "Target Audience",
    "Key Messages",
    "Content Plan",
  ];
  const strategy = strategyFields ?? client;
  const metrics = [
    {
      label: "Active Projects",
      value: projects.filter(({ status }) => status !== "Not Started").length,
      Icon: Folder,
      color: "blue",
    },
    {
      label: "Total Content",
      value: content.length,
      Icon: FileText,
      color: "slate",
    },
    {
      label: "In review",
      value: content.filter(({ status }) => status === "In review").length,
      Icon: CircleCheck,
      color: "green",
    },
  ];
  const goals = client.id === "lumi" && !strategyFields
    ? [
        "Increase brand awareness by 30%",
        "Drive engagement on social media",
        "Grow website traffic by 25%",
      ]
    : [strategy.goal];
  return (
    <div className="overview-content">
      <div className="overview-cards">
        <section className="dashboard-panel overview-card">
          <header className="overview-card-title">
            <h2>Client Overview</h2>
            <span className="client-badge gray">Sample data</span>
          </header>
          <div className="overview-metrics">
            {metrics.map(({ label, value, Icon, color }) => (
              <div key={label}>
                <Icon size={19} className={color} />
                <strong>{value}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="dashboard-panel overview-card strategy-glance">
          <header className="overview-card-title">
            <h2><Lightbulb size={16} /> Strategy at a glance</h2>
          </header>
          <p>{strategy.goal}</p>
          <Action onClick={() => onTab("Strategy & plan")}>
            View strategy <ArrowRight size={13} />
          </Action>
        </section>
      </div>
      <section className="dashboard-panel brief-panel">
        <div className="dashboard-panel-head">
          <div>
            <PanelHeading icon={Target}>Plan &amp; Strategy</PanelHeading>
            <p className="planning-period">Planning period · {quarterLabel}</p>
          </div>
          <Action onClick={() => onTab("Strategy & plan")}>
            Full strategy <ArrowRight size={13} />
          </Action>
        </div>
        <div className="brief-content">
          <CampaignSummary
            client={client}
            campaign={featuredCampaign}
            content={content}
            onCampaign={onCampaign}
          />
          <section className="brief-column" aria-label="Client strategy">
            <h3>Client strategy</h3>
            <div className="dashboard-tabs" aria-label="Strategy summary">
              {briefTabs.map((name) => (
                <button key={name} aria-pressed={briefTab === name} onClick={() => setBriefTab(name)}>
                  {name}
                </button>
              ))}
            </div>
            {briefTab === "Strategy" && <p>{strategy.message}</p>}
            {briefTab === "Goals" && (
              <ul className="brief-goals">
                {goals.map((goal) => (
                  <li key={goal}><Check size={14} aria-hidden="true" /> {goal}</li>
                ))}
              </ul>
            )}
            {briefTab === "Target Audience" && <p>{strategy.audience}</p>}
            {briefTab === "Key Messages" && <p>{strategy.message}</p>}
            {(briefTab === "Strategy" || briefTab === "Content Plan") && (
              <ul className="brief-pills" aria-label="Content pillars">
                {strategy.pillars.map((pillar) => (
                  <li key={pillar} className="client-badge gray">{pillar}</li>
                ))}
              </ul>
            )}
            {briefTab === "Content Plan" && (
              <button
                className="dashboard-text-button"
                onClick={() => onTab("Content")}
              >
                View content <ArrowRight size={13} />
              </button>
            )}
          </section>
        </div>
      </section>
      <Projects clientId={client.id} projects={projects} onSelect={onProject} />
    </div>
  );
}

function CampaignTable({
  campaigns,
  onSelect,
}: {
  campaigns: Campaign[];
  onSelect: (campaign: Campaign) => void;
}) {
  return (
    <div className="dashboard-table-wrap">
      <table className="dashboard-table">
        <thead>
          <tr>
            <th>Campaign Name</th>
            <th>Type</th>
            <th>Period</th>
            <th>Status</th>
            <th>Owner</th>
          </tr>
        </thead>
        <tbody>
          {campaigns.map((campaign, index) => (
            <tr key={campaign.name}>
              <td>
                <button
                  className="dashboard-row-link"
                  onClick={() => onSelect(campaign)}
                >
                  {campaign.name}
                </button>
                {campaign.title !== campaign.name && <small className="campaign-work-title">Work headline · {campaign.title}</small>}
              </td>
              <td>
                <span className={`client-badge ${campaign.tone}`}>
                  {campaign.type}
                </span>
              </td>
              <td>{campaignPeriod(campaign, true)}</td>
              <td>
                <CampaignStatus status={campaign.status} />
              </td>
              <td>
                <span className="table-owner">
                  <Portrait index={index % 3} />
                  {campaign.owner}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const dayMs = 86_400_000;
const firstDay = Date.parse(quarter.start);
const quarterDays = (Date.parse(quarter.end) - firstDay) / dayMs + 1;
const timePoint = (date: string) =>
  (100 * (Date.parse(date) - firstDay)) / dayMs / quarterDays;
const monthLabel = new Intl.DateTimeFormat("en-US", {
  month: "short", year: "numeric", timeZone: "UTC",
});
const markerLabel = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", timeZone: "UTC",
});
const planningStart = new Date(quarter.start);
const planningEnd = new Date(quarter.end);
const planningMonths: { label: string; days: number }[] = [];
for (
  let month = planningStart;
  month <= planningEnd;
  month = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1))
) {
  const lastDay = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0));
  const days = (Math.min(lastDay.getTime(), planningEnd.getTime()) - month.getTime()) / dayMs + 1;
  planningMonths.push({ label: monthLabel.format(month), days });
}

function Timeline({
  campaigns,
  onSelect,
}: {
  campaigns: Campaign[];
  onSelect: (campaign: Campaign) => void;
}) {
  return (
    <div className="campaign-chart">
      <div className="campaign-chart-months">
        <span />
        <div style={{ gridTemplateColumns: planningMonths.map(({ days }) => `${days}fr`).join(" ") }}>
          {planningMonths.map(({ label }) => <span key={label}>{label}</span>)}
        </div>
      </div>
      <div className="campaign-chart-rows">
        {campaigns.map((campaign) => (
          <div className="campaign-chart-row" key={campaign.name}>
            <button className="chart-label" onClick={() => onSelect(campaign)}>
              <i data-status={campaign.status} />
              {campaign.name}
            </button>
            <div className="chart-track">
              <button
                className="chart-bar" data-status={campaign.status}
                style={
                  {
                    "--start": `${timePoint(campaign.start)}%`,
                    "--duration": `${timePoint(campaign.end) - timePoint(campaign.start) + 100 / quarterDays}%`,
                  } as CSSProperties
                }
                onClick={() => onSelect(campaign)}
                aria-label={`${campaign.name}, ${campaignPeriod(campaign)}`}
              >
                {campaignPeriod(campaign)}
              </button>
            </div>
          </div>
        ))}
        <div
          className="chart-today"
          style={
            { "--marker": `${timePoint(quarter.marker)}%` } as CSSProperties
          }
        >
          <span>{markerLabel.format(new Date(quarter.marker))}</span>
        </div>
      </div>
    </div>
  );
}

function Strategy({
  client,
  campaigns,
  projects,
  content,
  onCampaign,
  onTab,
  plan,
  onPlans,
  section,
  setSection,
  fields,
  onEdit,
}: {
  client: Client;
  campaigns: Campaign[];
  projects: DashboardProject[];
  content: ContentItem[];
  onCampaign: (campaign: Campaign) => void;
  onTab: Props["onTab"];
  plan: Plan;
  onPlans: Props["onPlans"];
  section: StrategyView;
  setSection: (value: StrategyView) => void;
  fields?: DemoStrategy;
  onEdit?: () => void;
}) {
  const [timeline, setTimeline] = useState(true);
  const isLumi = client.id === "lumi";
  const strategy = fields ?? client;
  const blocks = [
    { Icon: Target, label: "Business Goal", value: strategy.goal },
    { Icon: Users, label: "Target Audience", value: strategy.audience },
    {
      Icon: Megaphone,
      label: "Key Message",
      value:
        !fields && isLumi
          ? "“Natural beauty. Confident you.”"
          : strategy.message,
    },
    { Icon: CalendarDays, label: "Timeframe", value: "Q4 2026 (Oct – Dec)" },
  ];
  const stats = [
    {
      Icon: Megaphone,
      label: "Total Campaigns",
      value: campaigns.length,
    },
    {
      Icon: Folder,
      label: "Total Projects",
      value: projects.length,
    },
    {
      Icon: FileText,
      label: "Planned Content",
      value: content.length,
    },
    {
      Icon: Users,
      label: "In review",
      value: content.filter(({ status }) => status === "In review").length,
    },
  ];
  return (
    <div className="strategy-content">
      {section === "Campaign Plan" && (
        <section className="dashboard-panel strategy-summary">
          <div className="strategy-intro">
            <span className="strategy-symbol">
              <Target size={31} />
            </span>
            <div>
              <h2>Marketing strategy &amp; plan</h2>
              <p>
                {isLumi && !fields
                  ? "Drive brand awareness and product consideration through compelling content across multiple channels, targeting Gen Z and Young Millennials."
                  : strategy.goal}
              </p>
            </div>
            <Action onClick={() => setSection("Strategy Document")}>
              <FileText size={14} /> View Strategy
            </Action>
          </div>
          <div className="strategy-blocks">
            {blocks.map(({ Icon, label, value }) => (
              <div key={label}>
                <Icon size={22} />
                <div>
                  <h3>{label}</h3>
                  <p>{value}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      <div className="dashboard-tabs strategy-tabs" aria-label="Strategy views">
        {(["Campaign Plan", "Strategy Document"] as const).map((name) => (
          <button
            key={name}
            aria-pressed={section === name}
            onClick={() => setSection(name)}
          >
            {name}
          </button>
        ))}
      </div>
      {section === "Campaign Plan" ? (
        <section className="dashboard-panel chart-panel">
          <div className="dashboard-panel-head">
            <PanelHeading icon={CalendarDays}>
              {timeline ? "Campaign Timeline" : "Campaign List"}
            </PanelHeading>
            <div className="chart-actions">
              <div className="dashboard-segment">
                <button
                  aria-pressed={timeline}
                  onClick={() => setTimeline(true)}
                >
                  Timeline
                </button>
                <button
                  aria-pressed={!timeline}
                  onClick={() => setTimeline(false)}
                >
                  List
                </button>
              </div>
              <Action primary onClick={() => onTab("Campaigns")}>
                <Megaphone size={14} /> View Campaigns
              </Action>
            </div>
          </div>
          {client.id !== "lumi" && (
            <p className="campaign-sample-note">Campaign dates and statuses here are sample planning values.</p>
          )}
          {timeline && !plan.timeline ? (
            <div className="content-empty">
              <strong>Timeline view requires Basic or Pro</strong>
              <p>Use the campaign list or compare the workspace plans.</p>
              <div className="chart-actions">
                <Action onClick={() => setTimeline(false)}>
                  Switch to list
                </Action>
                <Action onClick={onPlans}>View plans</Action>
              </div>
            </div>
          ) : timeline ? (
            <div className="campaign-chart-scroll" role="region"
              aria-label={`Campaign timeline · ${quarterLabel}`} tabIndex={0}>
              <Timeline campaigns={campaigns} onSelect={onCampaign} />
            </div>
          ) : (
            <CampaignTable campaigns={campaigns} onSelect={onCampaign} />
          )}
          <div className="strategy-stats">
            {stats.map(({ Icon, label, value }) => (
              <article key={label}>
                <span className="strategy-stat-icon">
                  <Icon size={21} />
                </span>
                <div>
                  <small>{label}</small>
                  <strong>{value}</strong>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <section className="dashboard-panel strategy-document">
          <div className="workspace-demo-toolbar">
            <PanelHeading icon={FileText}>Marketing Strategy &amp; Plan</PanelHeading>
            {onEdit && <Action onClick={onEdit}>Edit strategy</Action>}
          </div>
          <h3>Business Goal</h3>
          <p>{strategy.goal || "No goal set."}</p>
          <h3>Target Audience</h3>
          <p>{strategy.audience || "No audience set."}</p>
          <h3>Key Message</h3>
          <p>{strategy.message || "No key message yet."}</p>
          <h3>Content Pillars</h3>
          <ul className="strategy-pillars">
            {strategy.pillars.map((pillar) => (
              <li key={pillar}>{pillar}</li>
            ))}
          </ul>
        </section>
      )}
      {section === "Campaign Plan" && (
        <section className="dashboard-panel campaign-table-panel">
          <div className="dashboard-panel-head">
            <PanelHeading icon={Megaphone}>Campaigns</PanelHeading>
          </div>
          <CampaignTable campaigns={campaigns} onSelect={onCampaign} />
        </section>
      )}
    </div>
  );
}

function StrategyContext({
  campaigns,
  onPlan,
  onCampaign,
}: {
  campaigns: Campaign[];
  onPlan: () => void;
  onCampaign: (campaign: Campaign) => void;
}) {
  return (
    <aside className="strategy-rail" aria-label="Strategy context">
      <section className="dashboard-panel rail-card">
        <PanelHeading icon={CalendarDays}>Strategy context</PanelHeading>
        <p>Planning period · {quarterLabel}</p>
        <Action onClick={onPlan}>
          View campaign plan <ArrowRight size={14} />
        </Action>
      </section>
      <section className="dashboard-panel rail-card">
        <PanelHeading icon={Megaphone}>Campaigns &amp; content</PanelHeading>
        <div className="rail-actions">
          {campaigns.map((campaign) => (
            <Action key={campaign.name} onClick={() => onCampaign(campaign)}>
              {campaign.name} <ArrowRight size={14} />
            </Action>
          ))}
        </div>
      </section>
    </aside>
  );
}

function CampaignList({
  clientId,
  campaigns,
  onSelect,
}: {
  clientId: ClientId;
  campaigns: Campaign[];
  onSelect: (campaign: Campaign) => void;
}) {
  const [filter, setFilter] = useState("");
  const visible = campaigns.filter(
    (campaign) => !filter || campaign.status === filter,
  );
  return (
    <div className="overview-content">
      <div className="workspace-metrics approvals-metrics">
        {[
          { label: "Campaigns", count: campaigns.length },
          {
            label: "In progress",
            count: campaigns.filter(({ status }) => status === "In Progress")
              .length,
          },
          {
            label: "On track",
            count: campaigns.filter(({ status }) => status === "On Track")
              .length,
          },
        ].map(({ label, count }) => (
          <article key={label} className="dashboard-panel workspace-metric">
            <div>
              <p>{label}</p>
              <strong>{count}</strong>
            </div>
          </article>
        ))}
      </div>
      <section className="dashboard-panel campaign-table-panel">
        <div className="dashboard-panel-head">
          <PanelHeading icon={Megaphone}>Campaigns</PanelHeading>
        </div>
        {clientId !== "lumi" && (
          <p className="campaign-sample-note">Campaign dates and statuses here are sample planning values.</p>
        )}
        <div className="content-filters">
          <select
            aria-label="Filter campaign status"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="">All statuses</option>
            {["In Progress", "On Track", "Not Started"].map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </div>
        {visible.length > 0 ? (
          <CampaignTable campaigns={visible} onSelect={onSelect} />
        ) : (
          <p className="dashboard-empty">No campaigns match this status.</p>
        )}
      </section>
    </div>
  );
}

function StrategyRail({
  client,
  onTab,
  onCalendar,
}: Pick<Props, "client" | "onTab" | "onCalendar">) {
  return (
    <aside className="strategy-rail" aria-label="Strategy resources">
      <section className="dashboard-panel rail-card">
        <PanelHeading icon={Zap}>Quick Actions</PanelHeading>
        <div className="rail-actions">
          <Action onClick={() => onTab("Campaigns")}>
            <Megaphone size={15} /> View Campaigns
          </Action>
          <Action onClick={() => onTab("Projects")}>
            <Folder size={15} /> View Projects
          </Action>
          <Action onClick={() => onTab("Content")}>
            <FileText size={15} /> View Content
          </Action>
          <Action onClick={onCalendar}>
            <CalendarDays size={15} /> View Calendar
          </Action>
        </div>
      </section>
      <section className="dashboard-panel rail-card">
        <PanelHeading icon={Users}>Key Stakeholders</PanelHeading>
        <ul className="rail-people">
          {stakeholders.map((person) => (
            <li key={person.name}>
              <Portrait index={person.portrait} />
              <div>
                <strong>{person.name}</strong>
                <small>
                  {person.role}
                  {person.portrait === 0 && ` · ${client.name}`}
                </small>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="dashboard-panel rail-card">
        <PanelHeading icon={FileText}>Related Files</PanelHeading>
        <ul className="related-files">
          <li>
            <span className="file-mark rose">
              <FileText size={18} />
            </span>
            <div>
              Brand Strategy<small>Q4 2026 · strategy summary</small>
            </div>
          </li>
          <li>
            <span className="file-mark mint">
              <LayoutGrid size={17} />
            </span>
            <div>
              Content Plan Q4<small>Campaign and content schedule</small>
            </div>
          </li>
          <li>
            <span className="file-mark gray">
              <FileText size={18} />
            </span>
            <div>
              Creative Brief<small>Goals, audience and key message</small>
            </div>
          </li>
        </ul>
      </section>
      <section className="dashboard-panel rail-card">
        <PanelHeading icon={NotebookPen}>Notes</PanelHeading>
        <div className="strategy-note">
          <p>
            {client.id === "lumi"
              ? getRecordedCampaign(client.id, "Holiday Campaign")?.keyStrategy
              : client.goal}
          </p>
          <small>— Mai, Oct 12, 2026</small>
        </div>
      </section>
    </aside>
  );
}

function CampaignRail({
  client,
  campaign,
  content,
  onClose,
  onTab,
  onContent,
  focusOnOpen,
}: {
  client: Client;
  campaign: Campaign;
  content: ContentItem[];
  onClose: () => void;
  onTab: Props["onTab"];
  onContent: Props["onContent"];
  focusOnOpen: boolean;
}) {
  const [section, setSection] = useState("Details");
  const recorded = getRecordedCampaign(client.id, campaign.name);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (focusOnOpen) close.current?.focus({ preventScroll: true });
  }, [focusOnOpen]);
  const campaignItems = content.filter(
    (item) => item.campaign === campaign.name,
  );
  const cover = campaignArtwork(client.id, campaign.name);
  const contentStatuses = [
    "Draft",
    "In review",
    "Changes requested",
    "Approved",
  ];
  const overview = contentStatuses.map(
    (status) => campaignItems.filter((item) => item.status === status).length,
  );
  return (
    <aside
      className="campaign-rail"
      aria-label="Campaign details"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onClose();
        }
      }}
    >
      <header className="campaign-rail-head">
        <button
          className="icon-btn rail-back"
          aria-label="Back to client"
          onClick={onClose}
        >
          <ArrowLeft size={16} />
        </button>
        <h2>{campaign.name}</h2>
        <button
          ref={close}
          className="icon-btn rail-close"
          aria-label="Close campaign details"
          onClick={onClose}
        >
          <X size={16} />
        </button>
      </header>
      <div className="dashboard-tabs" aria-label="Campaign detail views">
        {["Details", "Timeline"].map((name) => (
          <button
            key={name}
            aria-pressed={section === name}
            onClick={() => setSection(name)}
          >
            {name}
          </button>
        ))}
      </div>
      {section === "Details" && (
        <>
          <img className="campaign-cover" src={cover} alt="" />
          <section className="rail-section">
            <h3>Campaign Info</h3>
            <dl className="campaign-properties">
              <dt>Client</dt>
              <dd>
                <i
                  className="client-swatch"
                  style={{ background: client.color }}
                />
                {client.name}
              </dd>
              <dt>Campaign</dt>
              <dd>
                <Folder size={14} />
                {campaign.name}
              </dd>
              {campaign.title !== campaign.name && <>
                <dt>Work headline</dt>
                <dd>{campaign.title}</dd>
              </>}
              <dt>Campaign schedule</dt>
              <dd>
                <CalendarDays size={14} />
                {recorded ? campaignPeriod(recorded, true) : "Not recorded"}
              </dd>
              <dt>Owner</dt>
              <dd>
                {recorded ? (
                  <>
                    <span className="portrait-stack">
                      <Portrait />
                      <Portrait index={1} />
                      <Portrait index={2} />
                    </span>
                    <span className="visually-hidden">{recorded.owner}</span>
                  </>
                ) : "Not recorded"}
              </dd>
              <dt>Status</dt>
              <dd>
                {recorded ? <CampaignStatus status={recorded.status} /> : "Not recorded"}
              </dd>
            </dl>
          </section>
          <section className="rail-section">
            <h3>{recorded ? "Campaign strategy" : "Client goal"}</h3>
            <p>{recorded?.keyStrategy ?? recorded?.summary ?? client.goal}</p>
            <Action onClick={() => onTab("Strategy & plan")}>
              View full plan <ArrowRight size={13} />
            </Action>
          </section>
          <section className="rail-section">
            <div className="spread">
              <h3>Content Overview</h3>
              <button
                className="dashboard-text-button"
                onClick={() => onTab("Content")}
              >
                See all <ArrowRight size={13} />
              </button>
            </div>
            {campaignItems.length > 0 && (
              <div className="campaign-progress" aria-hidden="true">
                {overview.map((count, index) => (
                  <span key={index} style={{ flex: count }} />
                ))}
              </div>
            )}
            <ul className="campaign-progress-labels">
              {contentStatuses.map((label, index) => (
                <li key={label}>
                  <i />
                  {label} <strong>{overview[index]}</strong>
                </li>
              ))}
            </ul>
            <div className="campaign-media">
              {campaignItems[0] && (
                <button
                  onClick={() => onContent(campaignItems[0])}
                  aria-label={`Open ${campaignItems[0].title}`}
                >
                  <img src={cover} alt="" />
                </button>
              )}
              {(!campaignItems[0] || cover !== clientArtwork[client.id]) && (
                <img src={clientArtwork[client.id]} alt="" />
              )}
              <button
                className="campaign-media-more"
                onClick={() => onTab("Content")}
                aria-label="View client content"
              >
                <ArrowRight size={18} />
              </button>
            </div>
            {campaignItems.length === 0 && (
              <p>No items in this campaign yet.</p>
            )}
          </section>
          <section className="rail-section">
            <h3>Quick Actions</h3>
            <div className="rail-actions">
              <Action primary onClick={() => onTab("Content")}>
                <FileText size={14} /> View Content
              </Action>
              <Action onClick={() => onTab("Projects")}>
                <Folder size={14} /> View Projects
              </Action>
            </div>
          </section>
        </>
      )}
      {section === "Timeline" && (
        <section className="rail-section">
          <h3>Campaign Timeline</h3>
          {recorded ? (
            <dl className="campaign-properties">
              <dt>Start</dt>
              <dd>{humanDate.format(new Date(recorded.start))}</dd>
              <dt>End</dt>
              <dd>{humanDate.format(new Date(recorded.end))}</dd>
            </dl>
          ) : <p>No start or end date is recorded for this campaign.</p>}
          <Action onClick={() => onTab("Strategy & plan")}>
            Open campaign plan <ArrowRight size={13} />
          </Action>
        </section>
      )}
    </aside>
  );
}

export default function ClientDashboard({
  client,
  tab,
  campaignName,
  showDetails,
  content,
  projects,
  plan,
  onTab,
  onCampaign,
  onContent,
  onProject,
  onAddProject,
  strategyFields,
  onEditStrategy,
  onPlans,
  onCalendar,
  onBack,
  children,
}: Props) {
  const campaigns = getCampaigns(client);
  const campaign = campaigns.find((item) => item.name === campaignName);
  const showCampaign = showDetails && campaign && tab === "Campaigns";
  const strategy = tab === "Strategy & plan";
  const [strategyView, setStrategyView] =
    useState<StrategyView>("Campaign Plan");
  const useRail = strategy || showCampaign;
  const campaignOpener = useRef<HTMLElement | null>(null);
  const showCampaignDetails = (next: Campaign) => {
    campaignOpener.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    onCampaign(next.name);
  };

  return (
    <div
      className={`client-dashboard ${strategy ? "strategy-dashboard" : "overview-dashboard"}${useRail ? " has-rail" : ""}`}
      data-client={client.id}
      style={{ "--client-identity-color": client.color } as CSSProperties}
    >
      <div className="client-dashboard-center">
        {strategy && (
          <button
            className="dashboard-text-button client-back"
            onClick={onBack}
          >
            <ArrowLeft size={13} /> Back to clients
          </button>
        )}
        <ClientIdentity client={client} cover={tab === "Overview"} strategy={strategy} />
        <nav
          className="dashboard-tabs client-tabs"
          aria-label="Client sections"
        >
          {clientTabs.map((name) => (
            <button
              key={name}
              aria-current={tab === name ? "page" : undefined}
              onClick={() => onTab(name)}
            >
              {name === "Strategy & plan" ? "Strategy & Plan" : name}
            </button>
          ))}
        </nav>
        {tab === "Overview" && (
          <Overview
            client={client}
            featuredCampaign={campaigns[0]}
            projects={projects}
            content={content}
            strategyFields={strategyFields}
            onTab={onTab}
            onProject={onProject}
            onCampaign={showCampaignDetails}
          />
        )}
        {strategy && (
          <Strategy
            client={client}
            campaigns={campaigns}
            projects={projects}
            content={content}
            onCampaign={showCampaignDetails}
            onTab={onTab}
            plan={plan}
            onPlans={onPlans}
            section={strategyView}
            setSection={setStrategyView}
            fields={strategyFields}
            onEdit={onEditStrategy}
          />
        )}
        {tab === "Campaigns" && (
          <CampaignList clientId={client.id} campaigns={campaigns} onSelect={showCampaignDetails} />
        )}
        {tab === "Projects" && (
          <div className="overview-content">
            <div className="workspace-demo-toolbar record-toolbar">
              <p className="muted">Project changes are saved in this browser.</p>
              {onAddProject && <Action primary onClick={onAddProject}><Plus size={15} /> New project</Action>}
            </div>
            <Projects
              clientId={client.id}
              projects={projects}
              onSelect={onProject}
            />
          </div>
        )}
        {tab === "Content" && (
          <div className="overview-content">{children}</div>
        )}
      </div>
      {strategy &&
        (strategyView === "Strategy Document" ? (
          <StrategyContext
            campaigns={campaigns}
            onPlan={() => setStrategyView("Campaign Plan")}
            onCampaign={showCampaignDetails}
          />
        ) : (
          <StrategyRail client={client} onTab={onTab} onCalendar={onCalendar} />
        ))}
      {showCampaign && (
        <CampaignRail
          key={campaign.name}
          client={client}
          campaign={campaign}
          content={content}
          focusOnOpen={tab === "Campaigns"}
          onClose={() => {
            onCampaign(null);
            if (campaignOpener.current?.isConnected)
              campaignOpener.current.focus();
          }}
          onTab={onTab}
          onContent={onContent}
        />
      )}
    </div>
  );
}

export function ProjectDetails({
  id,
  project,
  client,
  onClose,
  onContent,
  onAddContent,
  onEdit,
  onRemove,
  readOnly = false,
}: {
  id: string;
  project: DashboardProject;
  client: Client;
  onClose: () => void;
  onContent: () => void;
  readOnly?: boolean;
  onAddContent: () => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const [section, setSection] = useState<"Details" | "Files">("Details");
  return (
    <DetailPanel label="Project details" onClose={onClose}>
      <h2>{project.name}</h2>
      <img
        className="workspace-detail-cover"
        src={campaignArtwork(client.id, project.campaign)}
        alt=""
      />
      <CampaignStatus status={project.status} />
      {!readOnly && <div className="workspace-demo-toolbar">
        <Action onClick={onEdit}>Edit project</Action>
        <RemoveAction label="Delete project" stem={project.name} note="Linked content and files stay in the workspace." onRemove={onRemove} />
      </div>}
      <div className="dashboard-tabs" aria-label="Project detail views">
        {(["Details", "Files"] as const).map((name) => (
          <button key={name} aria-pressed={section === name} onClick={() => setSection(name)}>{name}</button>
        ))}
      </div>
      {section === "Files" ? (
        <WorkspaceFiles readOnly={readOnly} target={{ id: `project:${id}`, label: project.name }} />
      ) : <>
      <dl className="workspace-detail-properties">
        <div>
          <dt>Client</dt>
          <dd>{client.name}</dd>
        </div>
        <div>
          <dt>Campaign</dt>
          <dd>{project.campaign}</dd>
        </div>
        <div>
          <dt>Formats</dt>
          <dd>{project.format}</dd>
        </div>
        <div>
          <dt>Timeline</dt>
          <dd>{project.period}</dd>
        </div>
      </dl>
      <section className="dashboard-panel detail-preview">
        <h3>Content deliverables</h3>
        <p>
          {project.item?.title ??
            "No content is linked to this project yet."}
        </p>
      </section>
      <div className="billing-actions">
        <Action onClick={onContent}>View project content <ArrowRight size={14} /></Action>
        {!readOnly && <Action onClick={onAddContent}>New content</Action>}
      </div>
      </>}
    </DetailPanel>
  );
}
