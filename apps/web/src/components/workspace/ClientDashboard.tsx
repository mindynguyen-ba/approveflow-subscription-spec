"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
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
  Target,
  Users,
  X,
  Zap,
} from "lucide-react";
import { type Client, type ContentItem } from "../../lib/demo/fixtures";
import {
  campaignPeriod,
  getCampaigns,
  getProjects,
  quarter,
  renewalDate,
  stakeholders,
  type Campaign,
  type DashboardProject,
} from "../../lib/demo/client-dashboard";
import { type Plan, vnd } from "../../lib/entitlements/catalogue";

export const clientTabs = [
  "Overview",
  "Strategy & plan",
  "Campaigns",
  "Projects",
  "Content",
] as const;
export type ClientTab = (typeof clientTabs)[number];

type Props = {
  client: Client;
  tab: ClientTab;
  campaignName: string | null;
  content: ContentItem[];
  plan: Plan;
  onTab: (tab: ClientTab) => void;
  onCampaign: (name: string | null) => void;
  onContent: (item: ContentItem) => void;
  onPlans: () => void;
  onCalendar: () => void;
  onBack: () => void;
  children: ReactNode;
};

const media = "/client-dashboard/";
const campaignArt = media + "holiday.webp";
const skincareArt = media + "skincare.webp";
const quarterLabel = "Oct – Dec 2026";
const humanDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export function Portrait({ index = 0 }: { index?: number }) {
  return (
    <span
      className="person-photo"
      aria-hidden="true"
      style={{ backgroundPosition: `${index * 50}% center` }}
    />
  );
}

function StatusPill({ status }: { status: Campaign["status"] }) {
  const color =
    status === "On Track"
      ? "green"
      : status === "In Progress"
        ? "amber"
        : "gray";
  return (
    <span className={`client-status ${color}`}>
      <i />
      {status}
    </span>
  );
}

function Action({
  children,
  onClick,
  primary = false,
}: {
  children: ReactNode;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <button
      className={`dashboard-action${primary ? " filled" : ""}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function PanelHeading({
  icon: Icon,
  children,
}: {
  icon: typeof Folder;
  children: ReactNode;
}) {
  return (
    <h2 className="dashboard-heading">
      <Icon size={17} />
      {children}
    </h2>
  );
}

function Projects({
  projects,
  onSelect,
}: {
  projects: DashboardProject[];
  onSelect: (project: DashboardProject) => void;
}) {
  const [filter, setFilter] = useState("All Projects");
  const [view, setView] = useState<"list" | "grid">("list");
  const filters = [
    { label: "All Projects", rows: projects },
    {
      label: "In Progress",
      rows: projects.filter(
        (p) => p.status === "In Progress" || p.status === "On Track",
      ),
    },
    {
      label: "Not Started",
      rows: projects.filter((p) => p.status === "Not Started"),
    },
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
              <StatusPill status={project.status} />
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
              {visible.map((project, index) => (
                <tr key={project.name}>
                  <td>
                    <button
                      className="dashboard-row-link"
                      onClick={() => onSelect(project)}
                    >
                      <span
                        className={`project-thumb ${index % 2 === 0 ? "gift" : ""}`}
                        aria-hidden="true"
                      />
                      {project.name}
                    </button>
                  </td>
                  <td>{project.campaign}</td>
                  <td>{project.format}</td>
                  <td>{project.period}</td>
                  <td>
                    <StatusPill status={project.status} />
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

function Overview({
  client,
  campaign,
  projects,
  plan,
  contentCount,
  onTab,
  onPlans,
  onProject,
}: {
  client: Client;
  campaign: Campaign;
  projects: DashboardProject[];
  plan: Plan;
  contentCount: number;
  onTab: Props["onTab"];
  onPlans: Props["onPlans"];
  onProject: (project: DashboardProject) => void;
}) {
  const [briefTab, setBriefTab] = useState("Strategy");
  const briefTabs = [
    "Strategy",
    "Goals",
    "Target Audience",
    "Key Messages",
    "Content Plan",
  ];
  const isLumi = client.id === "lumi";
  const metrics = [
    {
      label: "Active Projects",
      value: isLumi ? 8 : projects.length,
      Icon: Folder,
      color: "blue",
    },
    {
      label: "Total Content",
      value: isLumi ? 42 : contentCount,
      Icon: FileText,
      color: "slate",
    },
    {
      label: "Approval Rate",
      value: isLumi ? "85%" : "—",
      Icon: CircleCheck,
      color: "green",
    },
  ];
  const goals = isLumi
    ? [
        "Increase brand awareness by 30%",
        "Drive engagement on social media",
        "Grow website traffic by 25%",
      ]
    : [client.goal];
  return (
    <div className="overview-content">
      <div className="overview-cards">
        <section className="dashboard-panel overview-card">
          <header className="overview-card-title">
            <h2>Client Overview</h2>
            <StatusPill status="On Track" />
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
        <section className="dashboard-panel overview-card billing-card">
          <header className="overview-card-title">
            <h2>Workspace Plan</h2>
            <span className="client-badge sand">{plan.name}</span>
          </header>
          <div className="workspace-price">
            <strong>{vnd(plan.price)}</strong>
            <span> / active member / month</span>
          </div>
          <p>Next billing: {humanDate.format(new Date(renewalDate))}</p>
          <button
            className="dashboard-text-button billing-link"
            onClick={onPlans}
          >
            View details <ArrowRight size={14} />
          </button>
        </section>
        <section className="dashboard-panel overview-card strategy-glance">
          <div>
            <header className="overview-card-title">
              <h2>
                <Lightbulb size={16} /> Strategy at a glance
              </h2>
            </header>
            <p>
              {isLumi
                ? "Focus on holiday campaign with multi-format content across Instagram and TikTok."
                : client.goal}
            </p>
            <Action onClick={() => onTab("Strategy & plan")}>
              View strategy <ArrowRight size={13} />
            </Action>
          </div>
          {isLumi && <div className="glance-image" aria-hidden="true" />}
        </section>
      </div>
      <section className="dashboard-panel brief-panel">
        <div className="dashboard-panel-head">
          <PanelHeading icon={Target}>Plan & Strategy</PanelHeading>
          <Action onClick={() => onTab("Strategy & plan")}>
            Full strategy <ArrowRight size={13} />
          </Action>
        </div>
        <div className="dashboard-tabs" aria-label="Strategy summary">
          {briefTabs.map((name) => (
            <button
              key={name}
              aria-pressed={briefTab === name}
              onClick={() => setBriefTab(name)}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="brief-content">
          <div className="brief-cover">
            {isLumi && <div className="brief-photo" aria-hidden="true" />}
            <div>
              <span className="client-badge sand">Q4 2026</span>
              <h3>{campaign.name}</h3>
              <p>{campaign.summary}</p>
              <div className="brief-period">
                <CalendarDays size={14} /> {quarterLabel} <i />{" "}
                <span>Active</span>
              </div>
            </div>
          </div>
          <div className="brief-column">
            <h3>
              {briefTab === "Target Audience"
                ? "Target Audience"
                : "Campaign Goals"}
            </h3>
            {briefTab === "Target Audience" ? (
              <p>{client.audience}</p>
            ) : (
              <ul>
                {goals.map((goal) => (
                  <li key={goal}>
                    <Check size={14} />
                    {goal}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="brief-column">
            <h3>
              {briefTab === "Key Messages"
                ? "Key Message"
                : briefTab === "Content Plan"
                  ? "Content Pillars"
                  : "Key Strategy"}
            </h3>
            <p>
              {briefTab === "Content Plan"
                ? "Explore the planned deliverables."
                : briefTab === "Key Messages" || !isLumi
                  ? client.message
                  : "Leverage holiday emotions through inspiring content, premium visuals, and authentic storytelling."}
            </p>
            <div className="brief-pills">
              {client.pillars.map((pillar, index) => (
                <span
                  key={pillar}
                  className={`client-badge ${index < 2 ? "lilac" : "gray"}`}
                >
                  {pillar}
                </span>
              ))}
            </div>
            {briefTab === "Content Plan" && (
              <button
                className="dashboard-text-button"
                onClick={() => onTab("Content")}
              >
                View content <ArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      </section>
      <Projects projects={projects} onSelect={onProject} />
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
                  {campaign.title}
                </button>
              </td>
              <td>
                <span className={`client-badge ${campaign.tone}`}>
                  {campaign.type}
                </span>
              </td>
              <td>{campaignPeriod(campaign)}, 2026</td>
              <td>
                <StatusPill status={campaign.status} />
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

function Timeline({
  campaigns,
  onSelect,
}: {
  campaigns: Campaign[];
  onSelect: (campaign: Campaign) => void;
}) {
  return (
    <div className="campaign-chart" aria-label="Q4 2026 campaign timeline">
      <div className="campaign-chart-months">
        <span />
        <div>
          <span>Oct 2026</span>
          <span>Nov 2026</span>
          <span>Dec 2026</span>
        </div>
      </div>
      <div className="campaign-chart-rows">
        {campaigns.map((campaign) => (
          <div className="campaign-chart-row" key={campaign.name}>
            <button className="chart-label" onClick={() => onSelect(campaign)}>
              <i className={campaign.tone} />
              {campaign.title}
            </button>
            <div className="chart-track">
              <button
                className={`chart-bar ${campaign.tone}`}
                style={
                  {
                    "--start": `${timePoint(campaign.start)}%`,
                    "--duration": `${timePoint(campaign.end) - timePoint(campaign.start) + 100 / quarterDays}%`,
                  } as CSSProperties
                }
                onClick={() => onSelect(campaign)}
                aria-label={`${campaign.title}, ${campaignPeriod(campaign)}`}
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
          <span>Nov 1</span>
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
}: {
  client: Client;
  campaigns: Campaign[];
  projects: DashboardProject[];
  content: ContentItem[];
  onCampaign: (campaign: Campaign) => void;
  onTab: Props["onTab"];
}) {
  const [section, setSection] = useState("Campaign Plan");
  const [timeline, setTimeline] = useState(true);
  const isLumi = client.id === "lumi";
  const blocks = [
    { Icon: Target, label: "Business Goal", value: client.goal },
    { Icon: Users, label: "Target Audience", value: client.audience },
    {
      Icon: Megaphone,
      label: "Key Message",
      value:
        client.id === "lumi"
          ? "“Natural beauty. Confident you.”"
          : client.message,
    },
    { Icon: CalendarDays, label: "Timeframe", value: "Q4 2026 (Oct – Dec)" },
  ];
  const stats = [
    {
      Icon: Megaphone,
      label: "Total Campaigns",
      value: campaigns.length,
      change: "+1",
    },
    {
      Icon: Folder,
      label: "Total Projects",
      value: isLumi ? 6 : projects.length,
      change: "+2",
    },
    {
      Icon: FileText,
      label: "Planned Content",
      value: isLumi ? 18 : content.length,
      change: "+5",
    },
    {
      Icon: Users,
      label: "Estimated Reach",
      value: isLumi ? "2.5M" : "—",
      change: "+12%",
    },
  ];
  return (
    <div className="strategy-content">
      <section className="dashboard-panel strategy-summary">
        <div className="strategy-intro">
          <span className="strategy-symbol">
            <Target size={31} />
          </span>
          <div>
            <h2>Marketing strategy &amp; plan</h2>
            <p>
              {isLumi
                ? "Drive brand awareness and product consideration through compelling content across multiple channels, targeting Gen Z and Young Millennials."
                : client.goal}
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
      <div className="dashboard-tabs strategy-tabs" aria-label="Strategy views">
        {["Campaign Plan", "Strategy Document"].map((name) => (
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
          {timeline ? (
            <div className="campaign-chart-scroll">
              <Timeline campaigns={campaigns} onSelect={onCampaign} />
            </div>
          ) : (
            <CampaignTable campaigns={campaigns} onSelect={onCampaign} />
          )}
          <div className="strategy-stats">
            {stats.map(({ Icon, label, value, change }) => (
              <article key={label}>
                <span className="strategy-stat-icon">
                  <Icon size={21} />
                </span>
                <div>
                  <small>{label}</small>
                  <strong>{value}</strong>
                  {isLumi && (
                    <small>
                      <em>↑ {change}</em> vs last month
                    </small>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <section className="dashboard-panel strategy-document">
          <PanelHeading icon={FileText}>Strategy Document</PanelHeading>
          <p>
            {client.goal} with content that connects with{" "}
            {client.audience.toLowerCase()}.
          </p>
          <h3>Key Message</h3>
          <p>{client.message}</p>
          <h3>Content Pillars</h3>
          <ul>
            {client.pillars.map((pillar) => (
              <li key={pillar}>{pillar}</li>
            ))}
          </ul>
        </section>
      )}
      <section className="dashboard-panel campaign-table-panel">
        <div className="dashboard-panel-head">
          <PanelHeading icon={Megaphone}>Campaigns</PanelHeading>
        </div>
        <CampaignTable campaigns={campaigns} onSelect={onCampaign} />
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
              ? "Focus on user-generated content and influencer collaboration for the Holiday campaign."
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
}: {
  client: Client;
  campaign: Campaign;
  content: ContentItem[];
  onClose: () => void;
  onTab: Props["onTab"];
  onContent: Props["onContent"];
}) {
  const [section, setSection] = useState("Details");
  const isLumi = client.id === "lumi";
  const campaignItems = content.filter(
    (item) => item.campaign === campaign.name,
  );
  const overview =
    isLumi && campaign.name === "Holiday Campaign"
      ? [12, 8, 10]
      : ["Draft", "In review", "Approved"].map(
          (status) =>
            campaignItems.filter((item) => item.status === status).length,
        );
  const total = overview.reduce((sum, value) => sum + value, 0);
  return (
    <aside className="campaign-rail" aria-label="Campaign details">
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
          className="icon-btn rail-close"
          aria-label="Close campaign details"
          onClick={onClose}
        >
          <X size={16} />
        </button>
      </header>
      <div className="dashboard-tabs" aria-label="Campaign detail views">
        {["Details", "Timeline", "Activity"].map((name) => (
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
          {isLumi && (
            <img
              className="campaign-cover"
              src={campaignArt}
              alt="Wrapped holiday gifts with evergreen branches"
            />
          )}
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
              <dt>Period</dt>
              <dd>
                <CalendarDays size={14} />
                {campaignPeriod(campaign)}, 2026
              </dd>
              <dt>Owner</dt>
              <dd>
                <span className="portrait-stack">
                  <Portrait />
                  <Portrait index={1} />
                  <Portrait index={2} />
                </span>
                <span className="visually-hidden">{campaign.owner}</span>
              </dd>
              <dt>Status</dt>
              <dd>
                <StatusPill status={campaign.status} />
              </dd>
            </dl>
          </section>
          <section className="rail-section">
            <h3>Strategy Summary</h3>
            <p>{campaign.summary}</p>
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
            <div className="campaign-progress" aria-hidden="true">
              {overview.map((count, index) => (
                <span key={index} style={{ flex: count }} />
              ))}
            </div>
            <ul className="campaign-progress-labels">
              {["Draft", "In Review", "Approved"].map((label, index) => (
                <li key={label}>
                  <i />
                  {label} <strong>{overview[index]}</strong>
                </li>
              ))}
            </ul>
            {isLumi && (
              <div className="campaign-media">
                {campaignItems[0] && (
                  <button
                    onClick={() => onContent(campaignItems[0])}
                    aria-label={`Open ${campaignItems[0].title}`}
                  >
                    <img src={campaignArt} alt="" />
                  </button>
                )}
                <img src={skincareArt} alt="Lumi skincare collection" />
                <button
                  className="campaign-media-more"
                  onClick={() => onTab("Content")}
                  aria-label="View client content"
                >
                  <ArrowRight size={18} />
                </button>
              </div>
            )}
            {total === 0 && <p>No items in this campaign yet.</p>}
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
          <dl className="campaign-properties">
            <dt>Start</dt>
            <dd>{humanDate.format(new Date(campaign.start))}</dd>
            <dt>End</dt>
            <dd>{humanDate.format(new Date(campaign.end))}</dd>
          </dl>
          <Action onClick={() => onTab("Strategy & plan")}>
            Open campaign plan <ArrowRight size={13} />
          </Action>
        </section>
      )}
      {section === "Activity" && (
        <section className="rail-section">
          <h3>Current Content Status</h3>
          {campaignItems.length ? (
            <ul className="related-files">
              {campaignItems.map((item) => (
                <li key={item.id}>
                  <FileText size={16} />
                  <div>
                    <button
                      className="dashboard-row-link"
                      onClick={() => onContent(item)}
                    >
                      {item.title}
                    </button>
                    <small>{item.status}</small>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p>No sample activity for this campaign.</p>
          )}
        </section>
      )}
    </aside>
  );
}

export default function ClientDashboard({
  client,
  tab,
  campaignName,
  content,
  plan,
  onTab,
  onCampaign,
  onContent,
  onPlans,
  onCalendar,
  onBack,
  children,
}: Props) {
  const campaigns = getCampaigns(client);
  const projects = getProjects(client);
  const campaign = campaigns.find((item) => item.name === campaignName);
  const showCampaign = campaign && (tab === "Overview" || tab === "Campaigns");
  const strategy = tab === "Strategy & plan";
  const useRail = strategy || showCampaign;
  const onProject = (project: DashboardProject) => {
    if (project.item) onContent(project.item);
    else {
      onCampaign(project.campaign);
      onTab("Campaigns");
    }
  };
  const showCampaignDetails = (next: Campaign) => {
    onCampaign(next.name);
    if (strategy) onTab("Campaigns");
  };

  return (
    <div
      className={`client-dashboard ${strategy ? "strategy-dashboard" : "overview-dashboard"}${useRail ? " has-rail" : ""}`}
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
        <header
          className={`dashboard-hero${client.id === "lumi" ? " has-photo" : ""}`}
        >
          <div className="dashboard-client-logo" aria-hidden="true">
            {client.id === "lumi" ? (
              <>
                <span>LUMI</span>
                <small>COSMETICS</small>
              </>
            ) : (
              client.initials
            )}
          </div>
          <div className="dashboard-client-intro">
            <div className="dashboard-client-name">
              <h1>{client.name}</h1>
              {strategy && (
                <span className="client-status green">
                  <i />
                  Active
                </span>
              )}
            </div>
            <p>{client.tagline}</p>
            {strategy && (
              <div className="client-metadata">
                <span>
                  <Users size={14} /> Client
                </span>
                <span>
                  <Folder size={14} /> {client.sector}
                </span>
                <span>
                  <CalendarDays size={14} /> Since Jan 2025
                </span>
              </div>
            )}
          </div>
        </header>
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
            campaign={campaign ?? campaigns[0]}
            projects={projects}
            plan={plan}
            contentCount={content.length}
            onTab={onTab}
            onPlans={onPlans}
            onProject={onProject}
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
          />
        )}
        {tab === "Campaigns" && (
          <div className="overview-content">
            <section className="dashboard-panel campaign-table-panel">
              <div className="dashboard-panel-head">
                <PanelHeading icon={Megaphone}>Campaigns</PanelHeading>
              </div>
              <CampaignTable
                campaigns={campaigns}
                onSelect={showCampaignDetails}
              />
            </section>
          </div>
        )}
        {tab === "Projects" && (
          <div className="overview-content">
            <Projects projects={projects} onSelect={onProject} />
          </div>
        )}
        {tab === "Content" && (
          <div className="overview-content">
            <h2>Client content plan</h2>
            {children}
          </div>
        )}
      </div>
      {strategy && (
        <StrategyRail client={client} onTab={onTab} onCalendar={onCalendar} />
      )}
      {showCampaign && (
        <CampaignRail
          key={campaign.name}
          client={client}
          campaign={campaign}
          content={content}
          onClose={() => onCampaign(null)}
          onTab={onTab}
          onContent={onContent}
        />
      )}
    </div>
  );
}
