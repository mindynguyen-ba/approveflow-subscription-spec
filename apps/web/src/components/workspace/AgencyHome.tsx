"use client";

import { ArrowRight, Building2, CalendarDays, CircleCheck } from "lucide-react";
import { getCampaigns } from "../../lib/demo/client-dashboard";
import { clients, formatContentDate, type ClientId, type ContentItem } from "../../lib/demo/fixtures";
import { byDueDate, clientName, ContentRows } from "./WorkspaceContent";
import { Action, PageHeader, PanelHeading } from "./WorkspaceUI";

export default function AgencyHome({
  onClient,
  onContent,
  onApprovals,
  items,
  reviewItems,
  projectCount,
}: {
  onClient: (id: ClientId) => void;
  onContent: (item: ContentItem) => void;
  onApprovals: () => void;
  items: ContentItem[];
  reviewItems: ContentItem[];
  projectCount: number;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const deadlines = items.filter(({ due }) => due >= today).sort(byDueDate).slice(0, 5);
  const metrics = [
    ["Client workspaces", clients.length],
    ["Projects", projectCount],
    ["In review queue", reviewItems.length],
    ["Content items", items.length],
  ] as const;

  return (
    <div className="workspace-stack agency-overview">
      <PageHeader title="Agency overview" description="Upcoming work across Studio Agency." />
      <dl className="workspace-metrics">
        {metrics.map(([label, value]) => (
          <div className="dashboard-panel workspace-metric" key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <section className="dashboard-panel workspace-section">
        <div className="dashboard-panel-head">
          <PanelHeading icon={CircleCheck}>Content awaiting review</PanelHeading>
          <Action onClick={onApprovals}>Review queue <ArrowRight size={14} aria-hidden="true" /></Action>
        </div>
        {reviewItems.length > 0
          ? <ContentRows rows={reviewItems} onSelect={onContent} view="Table" />
          : <p className="dashboard-empty">There’s no content waiting for review.</p>}
      </section>
      <div className="agency-overview-lists">
        <section className="dashboard-panel workspace-section">
          <div className="dashboard-panel-head"><PanelHeading icon={CalendarDays}>Upcoming deadlines</PanelHeading></div>
          {deadlines.length > 0 ? (
            <ul className="agency-deadlines">
              {deadlines.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => onContent(item)}>
                    <span><strong>{item.title}</strong><small>{clientName(item.client)}</small></span>
                    <time dateTime={item.due}>{formatContentDate(item.due)}</time>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="dashboard-empty">No deadlines are scheduled.</p>}
        </section>
        <section className="dashboard-panel workspace-section">
          <div className="dashboard-panel-head"><PanelHeading icon={Building2}>Client workspaces</PanelHeading></div>
          <ul className="agency-client-list">
            {clients.map((client) => (
              <li key={client.id}>
                <button className="agency-client" type="button" onClick={() => onClient(client.id)}>
                  <span className="avatar" aria-hidden="true">{client.initials}</span>
                  <span><strong>{client.name}</strong><small>{client.sector} · {getCampaigns(client).length} campaigns</small></span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
