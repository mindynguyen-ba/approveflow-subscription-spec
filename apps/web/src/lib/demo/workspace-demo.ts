"use client";

import { useEffect, useState } from "react";
import { getProjects, type DashboardProject } from "./client-dashboard";
import { clients, items, type ClientId, type ContentItem } from "./fixtures";

export type DemoProject = Omit<DashboardProject, "item"> & { id: string; client: ClientId };

export type DemoGuest = {
  id: string;
  name: string;
  email: string;
  client: ClientId;
  access: "Can approve" | "View only";
};

export type DemoStrategy = {
  goal: string;
  audience: string;
  message: string;
  pillars: readonly string[];
};

type DemoWorkspace = {
  content: ContentItem[];
  projects: DemoProject[];
  guests: DemoGuest[];
  strategy?: Partial<Record<ClientId, DemoStrategy>>;
};

const initialWorkspace: DemoWorkspace = {
  content: items,
  projects: clients.flatMap((client) =>
    getProjects(client).map(({ name, campaign, format, period, status, portrait }, index) => ({
      id: `${client.id}-${index}`, client: client.id, name, campaign, format, period, status, portrait,
    })),
  ),
  guests: [
    "Emma Carter", "David Kim", "Sarah Nguyen", "Alex Morgan",
    "Jamie Chen", "Taylor Park", "Jordan Lee", "Morgan Ellis",
  ].map((name, index) => ({
    id: `guest-${index}`,
    name,
    email: `${name.toLowerCase().replace(" ", ".")}@example.com`,
    client: clients[index % clients.length].id,
    access: "Can approve",
  })),
};

const storageKey = "approveflow:studio-agency:workspace-demo:v1";

export function useDemoWorkspace(readOnly: boolean) {
  const [updated, setWorkspace] = useState<DemoWorkspace | null>(null);
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    if (readOnly) return;
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored) {
        const data: DemoWorkspace = JSON.parse(stored);
        if (Array.isArray(data.content) && Array.isArray(data.projects) && Array.isArray(data.guests))
          setWorkspace(data);
      }
    } catch {
      setStorageError(true);
    }
  }, [readOnly]);
  useEffect(() => {
    if (readOnly || !updated) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(updated));
    } catch {
      setStorageError(true);
    }
  }, [readOnly, updated]);

  return {
    workspace: readOnly ? initialWorkspace : updated ?? initialWorkspace,
    updateWorkspace: (update: (workspace: DemoWorkspace) => DemoWorkspace) => {
      if (!readOnly) setWorkspace((previous) => update(previous ?? initialWorkspace));
    },
    storageError: !readOnly && storageError,
  };
}
