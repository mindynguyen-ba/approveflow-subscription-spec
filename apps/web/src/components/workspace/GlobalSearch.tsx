"use client";

import { useState, type RefObject } from "react";
import { Files, Folder, Search, Users, Workflow } from "lucide-react";
import { getCampaigns } from "../../lib/demo/client-dashboard";
import {
  clients,
  type ClientId,
  type ContentItem,
} from "../../lib/demo/fixtures";
import type { DemoProject } from "../../lib/demo/workspace-demo";

export function GlobalSearch({
  input,
  onClient,
  onCampaign,
  onProject,
  onContent,
  items,
  projects,
}: {
  input: RefObject<HTMLInputElement | null>;
  onClient: (id: ClientId) => void;
  onCampaign: (id: ClientId, name: string) => void;
  onProject: (id: ClientId, project: DemoProject) => void;
  onContent: (item: ContentItem) => void;
  items: ContentItem[];
  projects: DemoProject[];
}) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(false);
  const term = query.trim().toLowerCase();
  const matches = (...fields: string[]) =>
    fields.join(" ").toLowerCase().includes(term);
  const results = term
    ? [
        {
          label: "Clients",
          icon: Users,
          rows: clients
            .filter((client) => matches(client.name, client.sector))
            .map((client) => ({
              key: client.id,
              name: client.name,
              context: client.sector,
              select: () => onClient(client.id),
            })),
        },
        {
          label: "Campaigns",
          icon: Workflow,
          rows: clients.flatMap((client) => getCampaigns(client)
            .filter(({ name, title }) => matches(name, title, client.name))
            .map(({ name }) => ({
              key: `${client.id}:${name}`,
              name,
              context: client.name,
              select: () => onCampaign(client.id, name),
            }))),
        },
        {
          label: "Projects",
          icon: Folder,
          rows: clients.flatMap((client) =>
            projects.filter((project) => project.client === client.id)
              .filter((project) =>
                matches(project.name, project.campaign, client.name),
              )
              .map((project) => ({
                key: project.id,
                name: project.name,
                context: client.name,
                select: () => onProject(client.id, project),
              })),
          ),
        },
        {
          label: "Content",
          icon: Files,
          rows: items
            .filter((item) => {
              const client = clients.find(({ id }) => id === item.client)!;
              return matches(
                item.title,
                item.campaign,
                item.project,
                item.format,
                item.channel,
                client.name,
              );
            })
            .map((item) => ({
              key: item.id,
              name: item.title,
              context: item.project || "Unassigned",
              select: () => onContent(item),
            })),
        },
      ]
    : [];
  const open = active && term.length > 0;

  return (
    <div
      className="workspace-global-search"
      role="search"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setActive(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          setQuery("");
          input.current?.focus();
        }
        if (
          event.key === "ArrowDown" &&
          open &&
          event.target === input.current
        ) {
          event.preventDefault();
          event.currentTarget
            .querySelector<HTMLButtonElement>("button")
            ?.focus();
        }
      }}
    >
      <label className="search">
        <Search size={17} aria-hidden="true" />
        <input
          ref={input}
          type="search"
          aria-label="Search workspace"
          aria-controls={open ? "workspace-search-results" : undefined}
          placeholder="Search across workspace…"
          value={query}
          onFocus={() => setActive(true)}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {open && (
        <div
          id="workspace-search-results"
          className="dashboard-panel workspace-search-results"
          aria-label="Workspace search results"
        >
          {results.every(({ rows }) => rows.length === 0) && (
            <p role="status">No results for “{query.trim()}”.</p>
          )}
          {results.map(
            ({ label, icon: Icon, rows }) =>
              rows.length > 0 && (
                <section key={label} aria-label={label}>
                  <h2>{label}</h2>
                  {rows.map(({ key, name, context, select }) => (
                    <button
                      type="button"
                      key={key}
                      onClick={() => {
                        setQuery("");
                        setActive(false);
                        input.current?.focus();
                        select();
                      }}
                    >
                      <Icon size={16} aria-hidden="true" />
                      <span>
                        <strong>{name}</strong>
                        <small>{context}</small>
                      </span>
                    </button>
                  ))}
                </section>
              ),
          )}
        </div>
      )}
    </div>
  );
}
