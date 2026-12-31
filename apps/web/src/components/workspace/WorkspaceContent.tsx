"use client";

import { useState } from "react";
import { ContentCalendar } from "./ContentCalendar";
import {
  CalendarDays,
  Columns3,
  FileText,
  Folder,
  List,
  MoreHorizontal,
  Plus,
  SlidersHorizontal,
} from "lucide-react";
import {
  clients,
  formatContentDate,
  statuses,
  type ClientId,
  type ContentItem,
} from "../../lib/demo/fixtures";
import {
  Action,
  ContentStatusPill,
  DetailPanel,
  PanelHeading,
  RemoveAction,
  Thumbnail,
} from "./WorkspaceUI";
import { WorkspaceFiles } from "./WorkspaceFiles";

export type ContentView = "Table" | "Board" | "Calendar";
type RowsProps = {
  rows: ContentItem[];
  onSelect: (item: ContentItem) => void;
};

export function clientName(id: ClientId) {
  return clients.find((client) => client.id === id)!.name;
}

export const byDueDate = (a: ContentItem, b: ContentItem) =>
  a.due.localeCompare(b.due);

function ContentBoard({ rows, onSelect }: RowsProps) {
  return (
    <div className="content-board" role="region" aria-label="Content board" tabIndex={0}>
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
                <span className="content-tile-meta"><time dateTime={item.due}>{formatContentDate(item.due)}</time><span>{item.owner}</span></span>
              </button>
            ))}
          </section>
        );
      })}
    </div>
  );
}

export function ContentRows({
  rows,
  onSelect,
  view,
  onClear,
}: RowsProps & { view: ContentView; onClear?: () => void }) {
  if (view === "Calendar")
    return (
      <ContentCalendar rows={rows} onSelect={onSelect} onClear={onClear} />
    );
  if (!rows.length)
    return (
      <div className="content-empty">
        <Folder size={21} />
        <strong>No matching content</strong>
        <p>Try changing or clearing your filters.</p>
        {onClear && (
          <button
            type="button"
            className="dashboard-action filled"
            onClick={onClear}
          >
            Clear filters
          </button>
        )}
      </div>
    );
  if (view === "Board") return <ContentBoard rows={rows} onSelect={onSelect} />;

  return (
    <div className="dashboard-table-wrap" role="region" aria-label="Content table" tabIndex={0}>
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
              <td>
                <time dateTime={item.due}>{formatContentDate(item.due)}</time>
              </td>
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

export const emptyFilters = {
  client: "",
  campaign: "",
  project: "",
  format: "",
  status: "",
};

type Filters = typeof emptyFilters;

export function filterContent(rows: ContentItem[], filters: Filters) {
  return rows.filter((row) =>
    (Object.keys(filters) as (keyof Filters)[]).every(
      (key) => !filters[key] || row[key] === filters[key],
    ),
  );
}

export function ContentCollection({
  title,
  rows,
  onSelect,
  view,
  onView,
  filters,
  onFilters,
  onOpenFilters,
  clientScoped = false,
  mode = "content",
  onAdd,
}: RowsProps & {
  title: string;
  view: ContentView;
  onView: (value: ContentView) => void;
  filters: Filters;
  onFilters: (value: Filters) => void;
  onOpenFilters: () => void;
  clientScoped?: boolean;
  mode?: "content" | "calendar" | "approvals";
  onAdd?: () => void;
}) {
  const [draft, setDraft] = useState<Filters | null>(null);
  const [sort, setSort] = useState("default");
  const filtered = filterContent(rows, filters);
  if (sort === "soonest") filtered.sort(byDueDate);
  if (sort === "latest") filtered.sort((a, b) => byDueDate(b, a));
  const active = Object.values(filters).some(Boolean);
  const clientOptions = clients.map(({ id, name }) => ({
    value: id,
    label: name,
  }));
  const labels = ["client", "campaign", "project", "format", "status"] as const;
  const statusOptions =
    mode === "approvals"
      ? statuses.filter(
          (status) => status === "In review" || status === "Changes requested",
        )
      : statuses;
  const optionsFor = (key: (typeof labels)[number]) => {
    if (key === "client") return clientOptions;
    const values =
      key === "status"
        ? statusOptions
        : Array.from(new Set(rows.map((row) => row[key]))).sort();
    return values.map((value) => ({ value, label: value }));
  };
  const selectFilter = (
    key: (typeof labels)[number],
    values: Filters,
    onChange: (value: Filters) => void,
  ) => (
    <select
      key={key}
      aria-label={`Filter ${key}`}
      value={values[key]}
      onChange={(event) => onChange({ ...values, [key]: event.target.value })}
    >
      <option value="">All {key === "status" ? "statuses" : key + "s"}</option>
      {optionsFor(key).map(({ value, label }) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
  return (
    <section className="dashboard-panel workspace-section content-collection">
      <div className="dashboard-panel-head">
        <PanelHeading icon={view === "Calendar" ? CalendarDays : FileText}>
          {title}
        </PanelHeading>
        {mode === "content" && (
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
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="content-filters">
        {onAdd && <Action primary onClick={onAdd}><Plus size={15} /> New content</Action>}
        {!clientScoped && selectFilter("client", filters, onFilters)}
        {selectFilter("status", filters, onFilters)}
        {view !== "Calendar" && (
          <select aria-label="Sort content" value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="default">Sort by workspace order</option>
            <option value="soonest">Due date · soonest</option>
            <option value="latest">Due date · latest</option>
          </select>
        )}
        <button
          className="dashboard-action"
          type="button"
          onClick={() => {
            onOpenFilters();
            setDraft(filters);
          }}
        >
          <SlidersHorizontal size={14} aria-hidden="true" /> Filters
        </button>
        {active && (
          <button
            type="button"
            className="dashboard-text-button"
            onClick={() => onFilters(emptyFilters)}
          >
            Clear filters
          </button>
        )}
        {view !== "Calendar" && <span className="content-result-count" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? "item" : "items"}
        </span>}
      </div>
      {labels.some(
        (key) => key !== "client" && key !== "status" && filters[key],
      ) && (
        <div className="content-filter-tags" aria-label="Applied filters">
          {labels
            .filter(
              (key) => key !== "client" && key !== "status" && filters[key],
            )
            .map((key) => (
              <button
                type="button"
                className="dashboard-action"
                key={key}
                onClick={() => onFilters({ ...filters, [key]: "" })}
              >
                {filters[key]}{" "}
                <span aria-label={`Remove ${key} filter`}>×</span>
              </button>
            ))}
        </div>
      )}
      <ContentRows
        rows={filtered}
        onSelect={(item) => {
          setDraft(null);
          onSelect(item);
        }}
        view={view}
        onClear={active ? () => onFilters(emptyFilters) : undefined}
      />
      {draft && (
        <DetailPanel label="Filters" onClose={() => setDraft(null)}>
          <form
            className="content-filter-form"
            onSubmit={(event) => {
              event.preventDefault();
              onFilters(draft);
              setDraft(null);
            }}
          >
            {labels
              .filter((key) => !clientScoped || key !== "client")
              .map((key) => (
                <label key={key}>
                  {key}
                  {selectFilter(key, draft, setDraft)}
                </label>
              ))}
            <div className="spread">
              <button
                type="button"
                className="dashboard-action"
                onClick={() => setDraft(emptyFilters)}
              >
                Reset
              </button>
              <button type="submit" className="dashboard-action filled">
                Apply filters
              </button>
            </div>
          </form>
        </DetailPanel>
      )}
    </section>
  );
}

export function ContentDetails({
  item,
  onClose,
  onCampaign,
  onEdit,
  onRemove,
  readOnly = false,
}: {
  item: ContentItem;
  onClose: () => void;
  onCampaign?: () => void;
  readOnly?: boolean;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const [section, setSection] = useState("Details");
  const properties = [
    ["Client", clientName(item.client)],
    ["Campaign", item.campaign],
    ["Project", item.project || "Unassigned"],
    ["Format", item.format],
    ["Channel", item.channel],
    ["Due", formatContentDate(item.due)],
    ["Owner", item.owner],
  ];
  return (
    <DetailPanel label="Content details" onClose={onClose}>
      <div className="workspace-detail-title">
        <h2>{item.title}</h2>
      </div>
      <ContentStatusPill status={item.status} />
      {!readOnly && <div className="workspace-demo-toolbar">
        <Action primary onClick={onEdit}>Edit content</Action>
        <details className="workspace-detail-menu">
          <summary className="dashboard-action" aria-label="Content actions"><MoreHorizontal size={16} aria-hidden="true" /></summary>
          <div className="dashboard-panel workspace-detail-menu-items">
            <RemoveAction label="Delete content" stem={item.title} note="Attachments remain in workspace Files." onRemove={onRemove} />
          </div>
        </details>
      </div>}
      <div className="dashboard-tabs" aria-label="Content detail views">
        {["Details", "Brief", "Files"].map((name) => (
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
        <dl className="workspace-detail-properties">
          {properties.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {section === "Brief" && (
        <section className="dashboard-panel detail-preview">
          <h3>Creative brief</h3>
          <p>{item.brief}</p>
        </section>
      )}
      {section === "Files" && <WorkspaceFiles readOnly={readOnly} target={{ id: `content:${item.id}`, label: item.title }} />}
      {onCampaign && <Action onClick={onCampaign}>View campaign</Action>}
    </DetailPanel>
  );
}
