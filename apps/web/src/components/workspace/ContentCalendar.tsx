"use client";

import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Folder } from "lucide-react";
import { formatContentDate, type ContentItem } from "../../lib/demo/fixtures";
import { Thumbnail, ContentStatusPill } from "./WorkspaceUI";

const monthFormat = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const monthStart = (date: Date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));

export function ContentCalendar({
  rows,
  onSelect,
  onClear,
}: {
  rows: ContentItem[];
  onSelect: (item: ContentItem) => void;
  onClear?: () => void;
}) {
  const [mode, setMode] = useState<"Month" | "Agenda">("Month");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const [month, setMonth] = useState(() => monthStart(new Date()));
  const year = month.getUTCFullYear();
  const index = month.getUTCMonth();
  const monthId = month.toISOString().slice(0, 7);
  const monthLabel = monthFormat.format(month);
  const monthRows = rows.filter((item) => item.due.startsWith(monthId));
  const itemsByDate = new Map<string, ContentItem[]>();
  for (const item of [...monthRows].sort((first, second) =>
    first.due.localeCompare(second.due),
  )) {
    const entries = itemsByDate.get(item.due) ?? [];
    entries.push(item);
    itemsByDate.set(item.due, entries);
  }
  const firstDay = (month.getUTCDay() + 6) % 7;
  const totalDays = new Date(Date.UTC(year, index + 1, 0)).getUTCDate();
  const cellCount = Math.ceil((firstDay + totalDays) / 7) * 7;
  const moveToMonth = (next: Date) => {
    setMonth(next);
    setSelectedDate(null);
  };
  const changeMonth = (step: number) =>
    moveToMonth(new Date(Date.UTC(year, index + step, 1)));

  return (
    <section
      className="content-agenda"
      aria-label={`${monthLabel.split(" ")[0]} content schedule`}
    >
      <div className="content-agenda-month">
        <CalendarDays size={16} aria-hidden="true" />
        <strong aria-live="polite">{monthLabel}</strong>
        <span className="content-result-count" role="status">
          {monthRows.length} {monthRows.length === 1 ? "item" : "items"}
        </span>
        <div
          className="dashboard-segment"
          role="group"
          aria-label="Change month"
        >
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => changeMonth(-1)}
          >
            <ChevronLeft size={15} />
          </button>
          <button
            type="button"
            onClick={() => moveToMonth(monthStart(new Date()))}
          >
            Today
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => changeMonth(1)}
          >
            <ChevronRight size={15} />
          </button>
        </div>
        <div
          className="dashboard-segment"
          role="group"
          aria-label="Calendar views"
        >
          {(["Month", "Agenda"] as const).map((view) => (
            <button
              type="button"
              key={view}
              aria-pressed={mode === view}
              onClick={() => setMode(view)}
            >
              {view}
            </button>
          ))}
        </div>
      </div>
      {mode === "Month" && selectedDate && (
        <div className="calendar-selection" role="status">
          <strong>{formatContentDate(selectedDate)}</strong>
          <span>{itemsByDate.get(selectedDate)?.length ?? 0} scheduled</span>
          <button type="button" className="dashboard-text-button" onClick={() => setSelectedDate(null)}>Clear date</button>
        </div>
      )}
      {mode === "Month" && (
        <div
          className="calendar-scroll"
          tabIndex={0}
          role="region"
          aria-label="Month calendar"
        >
          <table className="calendar-month">
            <thead>
              <tr>
                {weekdays.map((day) => (
                  <th key={day} scope="col">
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: cellCount / 7 }, (_, week) => (
                <tr key={week}>
                  {Array.from({ length: 7 }, (_, day) => {
                    const date = new Date(
                      Date.UTC(year, index, week * 7 + day + 1 - firstDay),
                    );
                    const id = date.toISOString().slice(0, 10);
                    return (
                      <td
                        key={id}
                        className={
                          date.getUTCMonth() !== index
                            ? "outside-month"
                            : undefined
                        }
                      >
                        {date.getUTCMonth() === index ? (
                          <button type="button" className="calendar-date" aria-label={`Select ${formatContentDate(id)}`}
                            aria-pressed={id === selectedDate} onClick={() => setSelectedDate(id)}>
                            <time dateTime={id} aria-current={id === today ? "date" : undefined}>{date.getUTCDate()}</time>
                          </button>
                        ) : <time dateTime={id}>{date.getUTCDate()}</time>}
                        {itemsByDate.get(id)?.map((item) => (
                          <button
                            type="button"
                            className="calendar-event"
                            key={item.id}
                            onClick={() => onSelect(item)}
                          >
                            <ContentStatusPill status={item.status} />
                            <strong>{item.title}</strong>
                          </button>
                        ))}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {mode === "Agenda" &&
        Array.from(itemsByDate, ([day, items]) => (
          <div key={day} className="content-agenda-day">
            <time className="content-day-stamp" dateTime={day}
              aria-current={day === today ? "date" : undefined}>
              <span>{formatContentDate(day).split(" ")[0]}</span>
              <strong>{Number(day.slice(-2))}</strong>
            </time>
            <div className="content-agenda-items">
              {items.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className="content-agenda-row"
                  onClick={() => onSelect(item)}
                >
                  <Thumbnail item={item} />
                  <span>
                    <strong>{item.title}</strong>
                    <small>
                      {item.project} · {item.format}
                    </small>
                  </span>
                  <ContentStatusPill status={item.status} />
                </button>
              ))}
            </div>
          </div>
        ))}
      {monthRows.length === 0 && (
        <div className="content-empty">
          <Folder size={20} aria-hidden="true" />
          <strong>No matching content this month</strong>
          {onClear && (
            <button
              type="button"
              className="dashboard-action"
              onClick={onClear}
            >
              Clear filters
            </button>
          )}
        </div>
      )}
    </section>
  );
}
