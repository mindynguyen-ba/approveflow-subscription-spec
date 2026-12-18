# ApproveFlow web · Journey 1 demo

This desktop-first Customer App combines a fictional agency workspace with the Basic → Pro upgrade runtime. The demo uses Supabase Auth and PostgreSQL for billing context, a simulated checkout, verified callbacks, and persisted subscription and activation state. Human UAT-01–04 passed on a local app connected to hosted Supabase. [Demo acceptance](../../docs/11-live-demo/test-evidence.md#human-uat--journey-1--17-december-2026-ict)

## Run locally

From this directory, use Node `>=22.13`, then run `npm ci` and `npm run dev`. The settings in [.env.example](.env.example) list the server-side inputs for the configured demo. Use owner-only local settings and synthetic credentials. The fictional preview is available with demo billing disabled. [Deployment preflight](../../docs/11-live-demo/deployment-guide.md)

Run `npm run typecheck`, `npm test`, `npm run test:ui` and `npm run build` to verify the application.

## Scope and release status

- Pricing and the plan catalogue follow the BA baseline. The demo payment processor uses simulated outcomes and never requires real card data.
- The existing AP Support panel uses authorized workspace facts and Gemini when server settings are configured. The model was verified on six fictional questions. [Model evaluation](../../docs/11-live-demo/ap-support-runtime.md) · [Request observability](../../docs/11-live-demo/ap-support-observability.md)
- Local Grafana is the operator dashboard. The standalone System Explorer is historical. [Observability decision](../../docs/10-implementation/j1-observability-impact-assessment.md)
- Downgrade impact and recurring-payment recovery availability are read-only. Scheduled execution and recurring recovery remain later milestones. [Implementation scope](../../docs/10-implementation/implementation-scope.md)
- Vercel and public availability are pending Release Approval. [Day 3 checklist](../../docs/11-live-demo/day-3-pre-release.md)
