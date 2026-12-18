"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { X, type LucideIcon } from "lucide-react";
import type { ContentItem, ContentStatus } from "../../lib/demo/fixtures";
import { campaignArtwork } from "../../lib/demo/client-dashboard";

export function Portrait({ index = 0 }: { index?: number }) {
  return (
    <span
      className="person-photo"
      aria-hidden="true"
      style={{ backgroundPosition: `${index * 50}% center` }}
    />
  );
}

export function StatusPill({
  tone,
  children,
}: {
  tone: "green" | "amber" | "gray" | "rose";
  children: ReactNode;
}) {
  return (
    <span className={`client-status ${tone}`}>
      <i />
      {children}
    </span>
  );
}

export function Action({
  children,
  onClick,
  primary = false,
  disabled = false,
}: {
  children: ReactNode;
  onClick: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={`dashboard-action${primary ? " filled" : ""}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export function RemoveAction({ label, stem, note, disabled, onRemove }: {
  label: string;
  stem: string;
  note?: string;
  disabled?: boolean;
  onRemove: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  if (!confirm)
    return <Action disabled={disabled} onClick={() => setConfirm(true)}>{label}</Action>;
  return (
    <div className="workspace-remove-confirm" role="group" aria-label={`Confirm removal of ${stem}`}>
      <p>{label} <strong>{stem}</strong>? {note}</p>
      <Action onClick={() => setConfirm(false)}>Cancel</Action>
      <Action primary disabled={disabled} onClick={() => { setConfirm(false); onRemove(); }}>Confirm removal</Action>
    </div>
  );
}

export function PanelHeading({
  icon: Icon,
  children,
}: {
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <h2 className="dashboard-heading">
      <Icon size={17} />
      {children}
    </h2>
  );
}

export function PageHeader({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <header className="workspace-page-header">
      <span className="workspace-page-icon">
        <Icon size={23} />
      </span>
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children && <div className="workspace-page-meta">{children}</div>}
    </header>
  );
}

export function Quota({
  used,
  limit,
  unit = "",
}: {
  used: number;
  limit: number | null;
  unit?: string;
}) {
  const percentage = limit === null ? null : Math.round((used / limit) * 100);
  return (
    <>
      <div className="spread">
        <span>
          {used}
          {unit} / {limit === null ? "Unlimited" : limit + unit}
        </span>
        {percentage !== null && (
          <span className="small muted">{percentage}%</span>
        )}
      </div>
      {limit !== null && (
        <div className="quota-bar" aria-hidden="true">
          <div style={{ width: Math.min(100, (used / limit) * 100) + "%" }} />
        </div>
      )}
    </>
  );
}

export function DetailPanel({
  label,
  onClose,
  children,
  editor = false,
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
  editor?: boolean;
}) {
  const close = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    returnFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    close.current?.focus();
    return () => {
      if (returnFocus.current?.isConnected) returnFocus.current.focus();
    };
  }, []);

  return (<>
    {editor && <div className="workspace-editor-backdrop" aria-hidden="true" onClick={onClose} />}
    <aside
      className={`workspace-detail${editor ? " workspace-editor" : ""}`}
      aria-label={label}
      role={editor ? "dialog" : undefined}
      aria-modal={editor || undefined}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onClose();
        }
        if (!editor || event.key !== "Tab") return;
        const controls = event.currentTarget.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)',
        );
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }}
    >
      <div className="workspace-detail-heading">
        <span>{label}</span>
        <button
          ref={close}
          className="icon-btn"
          aria-label={`Close ${label.toLowerCase()}`}
          onClick={onClose}
        >
          <X size={17} />
        </button>
      </div>
      {children}
    </aside>
  </>);
}

const statusTones = {
  Draft: "gray",
  "In review": "amber",
  "Changes requested": "rose",
  Approved: "green",
} as const satisfies Record<ContentStatus, string>;

export function ContentStatusPill({ status }: { status: ContentStatus }) {
  return <StatusPill tone={statusTones[status]}>{status}</StatusPill>;
}

export function Thumbnail({ item }: { item: ContentItem }) {
  return (
    <span className="content-thumb" aria-hidden="true">
      <img src={campaignArtwork(item.client, item.campaign)} alt="" />
    </span>
  );
}
