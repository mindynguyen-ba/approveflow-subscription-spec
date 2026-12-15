"use client";

import {
  CalendarDays,
  Columns3,
  FileText,
  Folder,
  List,
  SlidersHorizontal,
} from "lucide-react";
import {
  clients,
  statuses,
  type ClientId,
  type ContentItem,
  type ContentStatus,
} from "../../lib/demo/fixtures";
import { DetailPanel, PanelHeading, StatusPill } from "./WorkspaceUI";
import { campaignArtwork } from "../../lib/demo/client-dashboard";

export type ContentView = "Table" | "Board" | "Calendar";
type RowsProps = {
  rows: ContentItem[];
  onSelect: (item: ContentItem) => void;
};

export function clientName(id: ClientId) {
  return clients.find((client) => client.id === id)!.name;
}

export const byDueDate = (a: ContentItem, b: ContentItem) =>
  Number(a.due.split(" ")[1]) - Number(b.due.split(" ")[1]);

const statusTones = {
  Draft: "gray",
  "In review": "amber",
  "Changes requested": "rose",
  Approved: "green",
} as const satisfies Record<ContentStatus, string>;

export function ContentStatusPill({ status }: { status: ContentStatus }) {
  return <StatusPill tone={statusTones[status]}>{status}</StatusPill>;
}

function Thumbnail({ item }: { item: ContentItem }) {
  return (
    <span className="content-thumb" aria-hidden="true">
      <img src={campaignArtwork(item.client, item.campaign)} alt="" />
    </span>
  );
}

function ContentBoard({ rows, onSelect }: RowsProps) {
  return (
    <div className="content-board" aria-label="Content board">
      {statuses.map((status) => {
        const lane = rows.filter((row) => row.status === status);
        return (
          <section className="content-lane" key={status} aria-label={status}>
            <header>
              <ContentStatusPill status={status} />
              <span>{lane.length}</span>
            </header>
            {lane.map((item) => (
              <button
                className="dashboard-panel content-tile"
                key={item.id}
                onClick={() => onSelect(item)}
              >
                <Thumbnail item={item} />
                <span>
                  <strong>{item.title}</strong>
                  <small>
                    {clientName(item.client)} · {item.format}
                  </small>
                </span>
                <time>{item.due}</time>
              </button>
            ))}
          </section>
        );
      })}
    </div>
  );
}

function ContentAgenda({ rows, onSelect }: RowsProps) {
  const days = new Map<string, ContentItem[]>();
  for (const item of [...rows].sort(byDueDate)) {
    const entries = days.get(item.due) ?? [];
    entries.push(item);
    days.set(item.due, entries);
  }
  return (
    <section className="content-agenda" aria-label="December content schedule">
      <div className="content-agenda-month">
        <CalendarDays size={16} /> December 2026
      </div>
      {Array.from(days, ([day, items]) => (
        <div key={day} className="content-agenda-day">
          <time className="content-day-stamp">
            <span>{day.split(" ")[0]}</span>
            <strong>{day.split(" ")[1]}</strong>
          </time>
          <div className="content-agenda-items">
            {items.map((item) => (
              <button
                key={item.id}
                className="content-agenda-row"
                onClick={() => onSelect(item)}
              >
                <Thumbnail item={item} />
                <span>
                  <strong>{item.title}</strong>
                  <small>
                    {clientName(item.client)} · {item.format}
                  </small>
                </span>
                <ContentStatusPill status={item.status} />
              </button>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

export function ContentRows({
  rows,
  onSelect,
  view,
}: RowsProps & { view: ContentView }) {
  if (!rows.length)
    return (
      <div className="content-empty">
        <Folder size={21} />
        <strong>No matching content</strong>
        <p>Try a different search or filter.</p>
      </div>
    );
  if (view === "Board") return <ContentBoard rows={rows} onSelect={onSelect} />;
  if (view === "Calendar")
    return <ContentAgenda rows={rows} onSelect={onSelect} />;

  return (
    <div className="dashboard-table-wrap">
      <table className="dashboard-table content-table">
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
            ].map((name) => (
              <th key={name} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((item) => (
            <tr key={item.id}>
              <td>
                <button
                  className="dashboard-row-link"
                  onClick={() => onSelect(item)}
                >
                  <Thumbnail item={item} />
                  {item.title}
                </button>
              </td>
              <td>{clientName(item.client)}</td>
              <td>{item.project}</td>
              <td>{item.format}</td>
              <td>
                <ContentStatusPill status={item.status} />
              </td>
              <td>{item.due}</td>
              <td>
                <span className="content-owner">{item.owner}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const views = [
  { label: "Table", icon: List },
  { label: "Board", icon: Columns3 },
  { label: "Calendar", icon: CalendarDays },
] as const;

export function ContentCollection({
  title,
  rows,
  onSelect,
  view,
  onView,
  status,
  onStatus,
  clientFilter,
}: RowsProps & {
  title: string;
  view: ContentView;
  onView: (value: ContentView) => void;
  status: string;
  onStatus: (value: string) => void;
  clientFilter?: { value: string; onChange: (value: string) => void };
}) {
  return (
    <section className="dashboard-panel workspace-section content-collection">
      <div className="dashboard-panel-head">
        <PanelHeading icon={view === "Calendar" ? CalendarDays : FileText}>
          {title}
        </PanelHeading>
        <div
          className="dashboard-segment content-view-controls"
          role="group"
          aria-label="Content views"
        >
          {views.map(({ label, icon: Icon }) => (
            <button
              key={label}
              aria-pressed={view === label}
              onClick={() => onView(label)}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="content-filters">
        <SlidersHorizontal size={15} aria-hidden="true" />
        {clientFilter && (
          <select
            aria-label="Filter client"
            value={clientFilter.value}
            onChange={(event) => clientFilter.onChange(event.target.value)}
          >
            <option>All clients</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
        )}
        <select
          aria-label="Filter status"
          value={status}
          onChange={(event) => onStatus(event.target.value)}
        >
          <option>All statuses</option>
          {statuses.map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
        <span className="content-result-count">
          {rows.length} {rows.length === 1 ? "item" : "items"}
        </span>
      </div>
      <ContentRows rows={rows} onSelect={onSelect} view={view} />
    </section>
  );
}

export function ContentDetails({
  item,
  onClose,
}: {
  item: ContentItem;
  onClose: () => void;
}) {
  const properties = [
    ["Client", clientName(item.client)],
    ["Campaign", item.campaign],
    ["Project", item.project],
    ["Format", item.format],
    ["Channel", item.channel],
    ["Due", item.due],
    ["Owner", item.owner],
  ];
  return (
    <DetailPanel label="Content details" onClose={onClose}>
      <img
        className="workspace-detail-cover"
        src={campaignArtwork(item.client, item.campaign)}
        alt=""
      />
      <div className="workspace-detail-title">
        <Thumbnail item={item} />
        <h2>{item.title}</h2>
      </div>
      <ContentStatusPill status={item.status} />
      <dl className="workspace-detail-properties">
        {properties.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <section className="dashboard-panel detail-preview">
        <h3>Content brief</h3>
        <p>{item.brief}</p>
      </section>
      <p className="workspace-detail-footnote">Read-only demo content.</p>
    </DetailPanel>
  );
}
