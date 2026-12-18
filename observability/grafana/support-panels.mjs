const datasource = { type: "loki", uid: "approveflow-j1-loki-local" };
const stream = '{service="approveflow-web",environment="local",stream="live"}';
const metrics = `${stream} | json event="event", status="status", latency_ms="latency_ms" | event="support.http" | __error__=""`;
const errors = `${stream} | json | event="support.http" | status >= 400 | __error__=""`;
const ids = new Set([201, 202, 203, 204, 205]);
const grid = (x, y, w, h) => ({ x, y, w, h });

export function appendSupportPanels(dashboard) {
  // The operations dashboard owns the other panel positions. Append this independent section below them.
  const panels = dashboard.panels.filter((panel) => !ids.has(panel.id));
  const y = panels.reduce((bottom, panel) => Math.max(bottom, panel.gridPos.y + panel.gridPos.h), 0);
  const stat = (id, x, title, description, expr, unit, color) => ({
    id, title, description, type: "stat", datasource, gridPos: grid(x, y + 1, 8, 4),
    fieldConfig: { defaults: { unit, color: { mode: "fixed", fixedColor: color } }, overrides: [] },
    options: { graphMode: "none", reduceOptions: { calcs: ["lastNotNull"], values: false, fields: "" } },
    targets: [{ refId: "A", datasource, editorMode: "code", queryType: "instant", expr }],
  });

  return { ...dashboard, panels: [...panels,
    { id: 201, title: "AP Support · local runtime", type: "row", collapsed: false, panels: [], gridPos: grid(0, y, 24, 1) },
    stat(202, 0, "AP Support requests", "Requests captured by the local spool in the selected time range.",
      `sum(count_over_time(${metrics} [$__range])) or vector(0)`, "none", "blue"),
    stat(203, 8, "AP Support server errors", "Count of AP Support responses with HTTP status 500 or above.",
      `sum(count_over_time(${metrics} | status >= 500 | __error__="" [$__range])) or vector(0)`, "none", "red"),
    stat(204, 16, "AP Support response latency p95", "95th percentile of server response latency across captured AP Support requests.",
      `quantile_over_time(0.95, ${metrics} | unwrap latency_ms | __error__="" [$__range]) by (service)`, "ms", "blue"),
    {
      id: 205, title: "AP Support error diagnostics", type: "logs", datasource, gridPos: grid(0, y + 5, 24, 8),
      description: "Local AP Support errors. Match the request ID in the Customer App to a log record.",
      options: { showTime: true, showLabels: false, showCommonLabels: false, enableLogDetails: true,
        wrapLogMessage: true, sortOrder: "Descending", dedupStrategy: "none" },
      targets: [{ refId: "A", datasource, editorMode: "code", queryType: "range", maxLines: 100,
        expr: `${errors} | line_format "{{.request_id}} · HTTP {{.status}} · {{.error_category}} · {{.latency_ms}} ms{{if .provider_status}} · provider HTTP {{.provider_status}}{{end}}"` }],
    },
  ] };
}
