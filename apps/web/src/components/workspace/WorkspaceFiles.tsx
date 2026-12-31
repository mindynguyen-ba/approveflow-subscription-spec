"use client";

import { useEffect, useState } from "react";
import { Download, FileUp, Files } from "lucide-react";
import { PageHeader, RemoveAction } from "./WorkspaceUI";

type AttachmentTarget = { id: string; label: string };
type Attachment = {
  id: string;
  target?: AttachmentTarget;
  file: File;
  uploaded: number;
};

function openFiles(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("approveflow-studio-agency-files", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("files", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function fileRows(change?: (store: IDBObjectStore) => void) {
  const db = await openFiles();
  try {
    return await new Promise<Attachment[]>((resolve, reject) => {
      const transaction = db.transaction("files", change ? "readwrite" : "readonly");
      const store = transaction.objectStore("files");
      change?.(store);
      const request = store.getAll();
      transaction.oncomplete = () => resolve(request.result as Attachment[]);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function WorkspaceFiles({ target, readOnly = false }: {
  target?: AttachmentTarget;
  readOnly?: boolean;
}) {
  if (!readOnly) return <BrowserWorkspaceFiles target={target} />;
  return (
    <div className={target ? "workspace-file-box" : "workspace-stack"}>
      {!target && <PageHeader title="Files" description="Browse sample workspace files." />}
      <section className="dashboard-panel workspace-section">
        <p className="muted">{target ? "No sample attachments." : "No sample files."}</p>
      </section>
    </div>
  );
}

function BrowserWorkspaceFiles({ target }: { target?: AttachmentTarget }) {
  const [rows, setRows] = useState<Attachment[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void fileRows()
      .then((files) => { if (active) setRows(files); })
      .catch(() => { if (active) setError("Browser file storage is unavailable."); });
    return () => { active = false; };
  }, []);

  async function update(change: (store: IDBObjectStore) => void) {
    setBusy(true);
    setError("");
    try {
      setRows(await fileRows(change));
    } catch {
      setError("Could not save the change. Check the browser’s available storage.");
    } finally {
      setBusy(false);
    }
  }

  const visible = (rows ?? [])
    .filter((row) => !target || row.target?.id === target.id)
    .sort((a, b) => b.uploaded - a.uploaded);

  return (
    <div className={target ? "workspace-file-box" : "workspace-stack"}>
      {!target && <PageHeader title="Files" description="Browse documents and attachments saved in this browser." />}
      <section className="dashboard-panel workspace-section">
        <div className="workspace-demo-toolbar">
          <span className="muted">{target ? "Attachments · stored in this browser" : `${visible.length} files · local demo`}</span>
          <label className="dashboard-action filled workspace-file-upload">
            <FileUp size={16} /> Upload files
            <input
              type="file"
              aria-label="Upload files"
              multiple
              disabled={busy || !rows}
              onChange={(event) => {
                const files = Array.from(event.currentTarget.files ?? []);
                event.currentTarget.value = "";
                if (!files.length) return;
                void update((store) => {
                  for (const file of files)
                    store.add({ id: crypto.randomUUID(), file, target, uploaded: Date.now() } satisfies Attachment);
                });
              }}
            />
          </label>
        </div>
        {error && <p role="alert">{error}</p>}
        {!rows && !error && <p role="status">Loading files…</p>}
        {rows && !visible.length && <p className="muted">No files yet.</p>}
        <ul className="workspace-demo-list">
          {visible.map(({ id, file, target: linked }) => (
            <li key={id}>
              <div>
                <strong>{file.name}</strong>
                <small>{Math.max(1, Math.ceil(file.size / 1024))} KB{!target && linked ? ` · ${linked.label}` : ""}</small>
              </div>
              <button className="dashboard-action" type="button" onClick={() => download(file)}><Download size={14} /> Download</button>
              <RemoveAction label="Remove file" stem={file.name} disabled={busy} onRemove={() => void update((store) => store.delete(id))} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
