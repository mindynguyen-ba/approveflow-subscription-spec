"use client";

import { useState, type FormEvent } from "react";
import { getCampaigns } from "../../lib/demo/client-dashboard";
import { clients, statuses, type ClientId, type ContentItem, type ContentStatus } from "../../lib/demo/fixtures";
import type { DemoProject, DemoStrategy } from "../../lib/demo/workspace-demo";
import { Action, DetailPanel } from "./WorkspaceUI";

export type RecordEditor =
  | { kind: "project"; client: ClientId; record?: DemoProject }
  | { kind: "content"; client: ClientId; record?: ContentItem; project?: string };

const projectStatuses: DemoProject["status"][] = ["Not Started", "In Progress", "On Track"];

export function WorkspaceRecordEditor({ editor, projects, onClose, onProject, onContent }: {
  editor: RecordEditor;
  projects: DemoProject[];
  onClose: () => void;
  onProject: (project: DemoProject) => void;
  onContent: (content: ContentItem) => void;
}) {
  const [client, setClient] = useState(editor.client);
  const [error, setError] = useState("");
  const content = editor.kind === "content" ? editor.record : undefined;
  const project = editor.kind === "project" ? editor.record : undefined;
  const [projectName, setProjectName] = useState(content?.project ?? (editor.kind === "content" ? editor.project ?? "" : ""));
  const editing = Boolean(editor.record);
  const label = `${editing ? "Edit" : "New"} ${editor.kind}`;
  const availableProjects = projects.filter((row) => row.client === client);
  const selectedProject = availableProjects.find(({ name }) => name === projectName);
  const chosenClient = clients.find(({ id }) => id === client)!;
  const campaigns = Array.from(new Set([
    ...getCampaigns(chosenClient).map(({ name }) => name),
    ...availableProjects.map(({ campaign }) => campaign),
    ...[editor.record?.campaign].filter((name): name is string => !!name),
  ]));

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? "").trim();
    const title = value("title");
    if (!title) {
      setError("Enter a name before saving.");
      return;
    }
    if (editor.kind === "project") {
      if (availableProjects.some(({ name, id }) => name.toLowerCase() === title.toLowerCase() && id !== project?.id)) {
        setError("A project with that name already exists for this client.");
        return;
      }
      onProject({
        id: project?.id ?? crypto.randomUUID(), client, name: title,
        campaign: value("campaign"), format: value("format"), period: value("period"),
        status: value("status") as DemoProject["status"], portrait: project?.portrait ?? 0,
      });
      return;
    }
    onContent({
      id: content?.id ?? crypto.randomUUID(), client, title,
      campaign: selectedProject?.campaign ?? value("campaign"), project: selectedProject?.name ?? "",
      format: value("format"), channel: value("channel"), status: value("status") as ContentStatus,
      due: value("due"), owner: value("owner"), brief: value("brief"),
    });
  }

  return (
    <DetailPanel label={label} onClose={onClose}>
      <h2>{label}</h2>
      <form className="workspace-demo-form" onSubmit={save}>
        <label>{editor.kind === "project" ? "Project name" : "Content title"}
          <input name="title" defaultValue={project?.name ?? content?.title} required maxLength={120} />
        </label>
        <label>Client
          <select value={client} disabled={editing || editor.kind === "project" || !!(editor.kind === "content" && editor.project)}
            onChange={(event) => { setClient(event.target.value as ClientId); setProjectName(""); }}>
            {clients.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        {editor.kind === "content" && (
          <label>Project
            <select value={projectName} onChange={(event) => setProjectName(event.target.value)}>
              <option value="">Unassigned</option>
              {availableProjects.map(({ id, name }) => <option key={id}>{name}</option>)}
            </select>
          </label>
        )}
        {selectedProject ? <p className="muted">Campaign · {selectedProject.campaign}</p> : (
          <label>Campaign
            <select name="campaign" key={client} defaultValue={editor.record?.campaign} required>
              {campaigns.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
        )}
        <label>Format<input name="format" defaultValue={project?.format ?? content?.format} maxLength={100} required /></label>
        <label>Status
          <select name="status" defaultValue={project?.status ?? content?.status}>
            {(editor.kind === "project" ? projectStatuses : statuses).map((status) => <option key={status}>{status}</option>)}
          </select>
        </label>
        {editor.kind === "project" ? (
          <label>Timeline<input name="period" defaultValue={project?.period} placeholder="Dec 1 – Dec 20" maxLength={100} /></label>
        ) : (
          <>
            <label>Channel<input name="channel" defaultValue={content?.channel} maxLength={80} required /></label>
            <label>Due date<input name="due" type="date" defaultValue={content?.due ?? new Date().toISOString().slice(0, 10)} required /></label>
            <label>Owner initials<input name="owner" defaultValue={content?.owner ?? "MN"} maxLength={5} required /></label>
            <label>Creative brief<textarea name="brief" rows={4} defaultValue={content?.brief} /></label>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="billing-actions">
          <button className="dashboard-action filled" type="submit">{editing ? "Save changes" : `Create ${editor.kind}`}</button>
          <Action onClick={onClose}>Cancel</Action>
        </div>
      </form>
    </DetailPanel>
  );
}

export function WorkspaceStrategyEditor({ strategy, onClose, onSave }: {
  strategy: DemoStrategy;
  onClose: () => void;
  onSave: (strategy: DemoStrategy) => void;
}) {
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name)).trim();
    onSave({
      goal: value("goal"),
      audience: value("audience"),
      message: value("message"),
      pillars: Array.from(new Set(value("pillars").split("\n").map((line) => line.trim()).filter(Boolean))),
    });
  }
  return (
    <DetailPanel label="Edit strategy" onClose={onClose}>
      <h2>Edit strategy</h2>
      <form className="workspace-demo-form" onSubmit={save}>
        <label>Business goal<textarea name="goal" defaultValue={strategy.goal} rows={3} /></label>
        <label>Target audience<textarea name="audience" defaultValue={strategy.audience} rows={3} /></label>
        <label>Key message<textarea name="message" defaultValue={strategy.message} rows={3} /></label>
        <label>Content pillars · one per line<textarea name="pillars" defaultValue={strategy.pillars.join("\n")} rows={4} /></label>
        <div className="billing-actions">
          <button className="dashboard-action filled" type="submit">Save strategy</button>
          <Action onClick={onClose}>Cancel</Action>
        </div>
      </form>
    </DetailPanel>
  );
}
