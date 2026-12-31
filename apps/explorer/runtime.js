const element = (id) => document.getElementById(id);
const filters = element("filters");
const workspace = element("workspace");
const correlation = element("correlation");
const runs = element("run");
const table = element("events");
const status = element("status");
const eventType = element("event-type");
const refresh = element("refresh");
const time = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});
let controller;
let data;

function message(text, error = false) {
  if (status.textContent !== text) status.textContent = text;
  status.classList.toggle("error", error);
}

function renderEvents() {
  const visible = data?.events.filter((event) => !eventType.value || event.event_type === eventType.value) ?? [];
  table.replaceChildren(...visible.map((event) => {
    const row = document.createElement("tr");
    for (const [label, text] of [
      ["Time (ICT)", time.format(new Date(event.occurred_at))],
      ["Event", event.event_type],
      ["Previous state", event.previous_state ?? "—"],
      ["New state", event.new_state ?? "—"],
    ]) {
      const cell = row.insertCell();
      cell.dataset.label = label;
      cell.textContent = text;
    }
    return row;
  }));
  const trace = element("trace");
  trace.hidden = !data?.events.length;
  if (!trace.hidden) {
    const lastState = data.events.findLast((event) => event.new_state)?.new_state;
    element("trace-id").textContent = data.correlation;
    element("request-id").textContent = data.events.findLast((event) => event.change_request_id)?.change_request_id ?? "—";
    element("request-state").textContent = lastState ?? "Quote only";
  }
  if (!data) return;
  if (visible.length) {
    message(`${visible.length} event${visible.length === 1 ? "" : "s"} · oldest to newest`);
  } else {
    message(data.events.length ? "No events match this event type." : "No persisted events match this selection.");
  }
}

async function load(showLoading = false) {
  if (controller && !showLoading) return;
  controller?.abort();
  const current = new AbortController();
  controller = current;
  if (showLoading) {
    data = undefined;
    renderEvents();
    runs.replaceChildren(new Option("Latest run", ""));
    runs.disabled = true;
    message("Loading events from Supabase…");
  }
  const url = new URL(location.href);
  try {
    const response = await fetch(`/explorer/events${url.search}`, { signal: current.signal });
    if (response.status === 401) return location.replace("/explorer");
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    if (controller !== current) return;
    if (JSON.stringify(result) !== JSON.stringify(data)) {
      data = result;
      const selected = url.searchParams.get("correlation") ?? "";
      runs.replaceChildren(new Option("Latest run", ""), ...result.runs.map((run) =>
        new Option(`${time.format(new Date(run.last_event_at))} · ${run.request_status ?? "Quote only"} · ${run.correlation_id.slice(0, 8)}`, run.correlation_id),
      ));
      if (selected && !result.runs.some((run) => run.correlation_id === selected)) {
        runs.add(new Option(`Search · ${selected.slice(0, 8)}`, selected));
      }
      runs.value = selected;
      runs.disabled = !result.runs.length && !selected;
      renderEvents();
    }
  } catch (error) {
    if (current.signal.aborted) return;
    data = undefined;
    renderEvents();
    message(error.message || "Could not load Supabase events.", true);
  } finally {
    if (controller === current) controller = undefined;
  }
}

function applySelection() {
  const url = new URL(location.href);
  const id = correlation.value.trim().toLowerCase();
  if (id && !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)) {
    correlation.setCustomValidity("Enter a complete correlation UUID.");
    correlation.reportValidity();
    return;
  }
  url.searchParams.set("workspace", workspace.value);
  if (id) url.searchParams.set("correlation", id);
  else url.searchParams.delete("correlation");
  history.replaceState(null, "", url);
  for (const link of document.querySelectorAll("[data-tab]")) {
    const next = new URL(url);
    next.searchParams.set("tab", link.dataset.tab);
    link.href = next.pathname + next.search;
  }
  void load(true);
}

filters.addEventListener("submit", (event) => {
  event.preventDefault();
  applySelection();
});
correlation.addEventListener("input", () => correlation.setCustomValidity(""));
workspace.addEventListener("change", () => {
  correlation.value = "";
  correlation.setCustomValidity("");
  applySelection();
});
runs.addEventListener("change", () => {
  correlation.value = runs.value;
  correlation.setCustomValidity("");
  applySelection();
});
eventType.addEventListener("change", () => { if (data) renderEvents(); });
refresh.addEventListener("click", () => void load(true));
setInterval(() => {
  if (element("auto-refresh").checked && document.visibilityState === "visible") void load();
}, 5000);

void load(true);
