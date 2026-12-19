"use client";

import { useState, type FormEvent } from "react";
import { Settings2, UserPlus, Users } from "lucide-react";
import { clients } from "../../lib/demo/fixtures";
import type { DemoGuest } from "../../lib/demo/workspace-demo";
import { Action, PageHeader, PanelHeading, RemoveAction } from "./WorkspaceUI";

export function WorkspacePeople({ guests, onSave, onRemove, readOnly = false }: {
  guests: DemoGuest[];
  readOnly?: boolean;
  onSave: (guest: DemoGuest) => void;
  onRemove: (id: string) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  function addGuest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    const email = String(form.get("email")).trim().toLowerCase();
    const client = clients.find(({ id }) => id === form.get("client"));
    if (!name || !client || !email.endsWith("@example.com")) {
      setError("Enter a name and a sample email ending in @example.com.");
      return;
    }
    if (guests.some((guest) => guest.email === email)) {
      setError("That address is already in the guest directory.");
      return;
    }
    onSave({
      id: crypto.randomUUID(), name, email, client: client.id,
      access: form.get("access") === "View only" ? "View only" : "Can approve",
    });
    setAdding(false);
    setError("");
  }

  return (
    <div className="workspace-stack">
      <PageHeader title="Workspace settings" description={readOnly ? "Browse sample people in the Studio Agency showcase." : "Manage people in the Studio Agency demo."} />
      <section className="dashboard-panel workspace-section">
        <div className="workspace-demo-toolbar">
          <PanelHeading icon={Users}>Guest approvers</PanelHeading>
          {!readOnly && !adding && <Action primary onClick={() => setAdding(true)}><UserPlus size={16} /> Add guest</Action>}
        </div>
        <p className="muted">Guests are non-billable. {readOnly ? "Access levels below are samples." : "These demo permissions are saved in this browser."}</p>
        {!readOnly && adding && (
          <form className="workspace-demo-form guest-form" onSubmit={addGuest}>
            <label>Name<input name="name" autoComplete="off" required maxLength={100} /></label>
            <label>Sample email<input name="email" type="email" placeholder="guest@example.com" autoComplete="off" required /></label>
            <label>Client
              <select name="client">{clients.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select>
            </label>
            <label>Guest permission
              <select name="access"><option>Can approve</option><option>View only</option></select>
            </label>
            {error && <p role="alert">{error}</p>}
            <div className="billing-actions">
              <button className="dashboard-action filled" type="submit">Save guest</button>
              <Action onClick={() => { setAdding(false); setError(""); }}>Cancel</Action>
            </div>
          </form>
        )}
        {!guests.length && <p className="muted">No guest approvers yet.</p>}
        <ul className="workspace-demo-list">
          {guests.map((guest) => (
            <li key={guest.id}>
              <span className="avatar" aria-hidden="true">{guest.name.slice(0, 1)}</span>
              <div>
                <strong>{guest.name}</strong>
                <small>{guest.email} · {clients.find(({ id }) => id === guest.client)?.name}</small>
              </div>
              {readOnly ? <span>{guest.access}</span> : <>
              <select
                className="workspace-demo-select"
                aria-label={`Permission for ${guest.name}`}
                value={guest.access}
                onChange={(event) => onSave({ ...guest, access: event.target.value === "View only" ? "View only" : "Can approve" })}
              >
                <option>Can approve</option>
                <option>View only</option>
              </select>
              <RemoveAction label="Remove guest" stem={guest.name} onRemove={() => onRemove(guest.id)} />
              </>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
