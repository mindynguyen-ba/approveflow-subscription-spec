"use client";

import { useLayoutEffect, useRef, useState, type FormEvent, type ReactNode, type RefObject } from "react";
import { getCampaigns } from "../../lib/demo/client-dashboard";
import { clients, statuses, type ClientId, type ContentItem, type ContentStatus } from "../../lib/demo/fixtures";
import type { DemoProject, DemoStrategy } from "../../lib/demo/workspace-demo";
import { Action, DetailPanel } from "./WorkspaceUI";

export type RecordEditor =
  | { kind: "project"; client: ClientId; record?: DemoProject }
  | { kind: "content"; client: ClientId; record?: ContentItem; project?: string };

const projectStatuses: DemoProject["status"][] = ["Not Started", "In Progress", "On Track"];

type DraftGuard = RefObject<(() => boolean) | null>;

function EditorForm({ label, onClose, onSave, guard, submitLabel, error, children }: {
  label: string;
  onClose: () => void;
  onSave: (event: FormEvent<HTMLFormElement>) => void;
  guard: DraftGuard;
  submitLabel: string;
  error?: string;
  children: ReactNode;
}) {
  const form = useRef<HTMLFormElement>(null);
  useLayoutEffect(() => {
    const snapshot = () => JSON.stringify(Array.from(new FormData(form.current!).entries()));
    const baseline = snapshot();
    guard.current = () => snapshot() !== baseline;
    return () => { guard.current = null; };
  }, [guard]);
  return (
    <DetailPanel label={label} onClose={onClose} editor>
      <form ref={form} className="workspace-demo-form workspace-editor-form" onSubmit={onSave}>
        <div className="workspace-editor-fields">
          <h2>{label}</h2>
          {children}
        </div>
        <div className="workspace-editor-actions">
          {error && <p role="alert">{error}</p>}
          <div className="billing-actions">
            <button className="dashboard-action filled" type="submit">{submitLabel}</button>
            <Action onClick={onClose}>Cancel</Action>
          </div>
        </div>
      </form>
    </DetailPanel>
  );
}

export function WorkspaceRecordEditor({ editor, projects, onClose, onProject, onContent, guard }: {
  editor: RecordEditor;
  projects: DemoProject[];
  onClose: () => void;
  onProject: (project: DemoProject) => void;
  onContent: (content: ContentItem) => void;
  guard: DraftGuard;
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
    <EditorForm label={label} onClose={onClose} guard={guard} onSave={save} error={error}
      submitLabel={editing ? "Save changes" : `Create ${editor.kind}`}>
      <fieldset className="editor-section">
        <legend>Identity</legend>
        <label>{editor.kind === "project" ? "Project name" : "Content title"}
          <input name="title" defaultValue={project?.name ?? content?.title} required maxLength={120} />
        </label>
        <label>Client
          <select name="client" value={client} disabled={editing || editor.kind === "project" || !!(editor.kind === "content" && editor.project)}
            onChange={(event) => { setClient(event.target.value as ClientId); setProjectName(""); }}>
            {clients.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        {editor.kind === "content" && (
          <label>Project
            <select name="project" value={projectName} onChange={(event) => setProjectName(event.target.value)}>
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
        {editor.kind === "content" && <label>Channel<input name="channel" defaultValue={content?.channel} maxLength={80} required /></label>}
      </fieldset>
      <fieldset className="editor-section">
        <legend>{editor.kind === "project" ? "Schedule" : "Schedule and ownership"}</legend>
        {editor.kind === "project" ? (
          <label>Timeline<input name="period" defaultValue={project?.period} placeholder="Dec 1 – Dec 20" maxLength={100} /></label>
        ) : (
          <>
            <label>Due date<input name="due" type="date" defaultValue={content?.due ?? new Date().toISOString().slice(0, 10)} required /></label>
            <label>Owner initials<input name="owner" defaultValue={content?.owner ?? "MN"} maxLength={5} required /></label>
          </>
        )}
      </fieldset>
      {editor.kind === "content" && <fieldset className="editor-section">
        <legend>Creative brief</legend>
        <label className="visually-hidden" htmlFor="creative-brief">Creative brief</label>
        <textarea id="creative-brief" name="brief" rows={4} defaultValue={content?.brief} />
      </fieldset>}
    </EditorForm>
  );
}

export function WorkspaceStrategyEditor({ strategy, onClose, onSave, guard }: {
  strategy: DemoStrategy;
  onClose: () => void;
  onSave: (strategy: DemoStrategy) => void;
  guard: DraftGuard;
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
    <EditorForm label="Edit strategy" onClose={onClose} guard={guard} onSave={save} submitLabel="Save strategy">
        <label>Business goal<textarea name="goal" defaultValue={strategy.goal} rows={3} /></label>
        <label>Target audience<textarea name="audience" defaultValue={strategy.audience} rows={3} /></label>
        <label>Key message<textarea name="message" defaultValue={strategy.message} rows={3} /></label>
        <label>Content pillars · one per line<textarea name="pillars" defaultValue={strategy.pillars.join("\n")} rows={4} /></label>
    </EditorForm>
  );
}
