"use client";

import {
  ArrowRight,
  Building2,
  CalendarDays,
  CircleCheck,
  Crown,
  Files,
  Folder,
  House,
  Zap,
} from "lucide-react";
import { getCampaigns } from "../../lib/demo/client-dashboard";
import {
  clients,
  items,
  usage,
  type ClientId,
  type ContentItem,
} from "../../lib/demo/fixtures";
import { byDueDate, ContentRows } from "./WorkspaceContent";
import { Action, PanelHeading } from "./WorkspaceUI";

type HomeDestination =
  | "All content"
  | "Approvals"
  | "Calendar"
  | "Plans & usage";

export default function AgencyHome({
  onClient,
  onContent,
  onNavigate,
}: {
  onClient: (id: ClientId) => void;
  onContent: (item: ContentItem) => void;
  onNavigate: (page: HomeDestination) => void;
}) {
  const reviewing = items.filter((item) => item.status === "In review");
  const metrics = [
    { label: "Clients", value: clients.length, icon: Building2 },
    { label: "Active projects", value: usage.projects, icon: Folder },
    { label: "In review", value: reviewing.length, icon: CircleCheck },
    { label: "Content shown", value: items.length, icon: Files },
  ];
  const actions = [
    { label: "View content", destination: "All content", icon: Files },
    { label: "View approvals", destination: "Approvals", icon: CircleCheck },
    { label: "View calendar", destination: "Calendar", icon: CalendarDays },
    { label: "View plans", destination: "Plans & usage", icon: Crown },
  ] as const;
  const schedule = [...items].sort(byDueDate).slice(0, 3);
  return (
    <div className="agency-layout">
      <div className="workspace-stack">
        <header className="dashboard-panel agency-banner">
          <div className="agency-banner-copy">
            <span className="agency-name">
              <House size={15} /> Studio Agency
            </span>
            <h1>Agency overview</h1>
            <p>Track client work, upcoming deadlines and content in review.</p>
          </div>
          <button className="agency-feature" onClick={() => onClient("lumi")}>
            <span>
              <small>Featured client</small>
              <strong>Lumi Cosmetics</strong>
            </span>
            <ArrowRight size={17} />
          </button>
        </header>
        <div className="workspace-metrics">
          {metrics.map(({ label, value, icon: Icon }) => (
            <article className="dashboard-panel workspace-metric" key={label}>
              <span className="workspace-metric-icon">
                <Icon size={19} />
              </span>
              <div>
                <p>{label}</p>
                <strong>{value}</strong>
              </div>
            </article>
          ))}
        </div>
        <section className="dashboard-panel workspace-section">
          <div className="dashboard-panel-head">
            <PanelHeading icon={Building2}>Client workspaces</PanelHeading>
          </div>
          <div className="agency-clients">
            {clients.map((client) => (
              <button
                className={`agency-client ${client.id}`}
                key={client.id}
                onClick={() => onClient(client.id)}
              >
                <span className="agency-client-logo">{client.initials}</span>
                <span>
                  <strong>{client.name}</strong>
                  <small>
                    {client.sector} · {getCampaigns(client).length} campaigns
                  </small>
                </span>
                <ArrowRight size={15} />
              </button>
            ))}
          </div>
        </section>
        <section className="dashboard-panel workspace-section">
          <div className="dashboard-panel-head">
            <PanelHeading icon={CircleCheck}>
              Content awaiting review
            </PanelHeading>
            <Action onClick={() => onNavigate("Approvals")}>
              Review queue <ArrowRight size={13} />
            </Action>
          </div>
          <ContentRows rows={reviewing} onSelect={onContent} view="Table" />
        </section>
        <section className="dashboard-panel workspace-section">
          <div className="dashboard-panel-head">
            <PanelHeading icon={Files}>Content library</PanelHeading>
            <Action onClick={() => onNavigate("All content")}>
              View full library <ArrowRight size={13} />
            </Action>
          </div>
          <ContentRows
            rows={items.slice(0, 3)}
            onSelect={onContent}
            view="Table"
          />
        </section>
      </div>
      <aside className="agency-rail" aria-label="Workspace resources">
        <section className="dashboard-panel rail-card">
          <PanelHeading icon={Zap}>Quick Actions</PanelHeading>
          <div className="rail-actions">
            {actions.map(({ label, destination, icon: Icon }) => (
              <Action key={destination} onClick={() => onNavigate(destination)}>
                <Icon size={15} />
                {label}
              </Action>
            ))}
          </div>
        </section>
        <section className="dashboard-panel rail-card">
          <PanelHeading icon={CalendarDays}>Upcoming deadlines</PanelHeading>
          <ul className="agency-deadlines">
            {schedule.map((item) => (
              <li key={item.id}>
                <button onClick={() => onContent(item)}>
                  <time>{item.due}</time>
                  <span>{item.title}</span>
                  <ArrowRight size={13} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  );
}
