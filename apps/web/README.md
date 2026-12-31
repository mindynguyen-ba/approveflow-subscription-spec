# ApproveFlow web · Journey 1 demo

This desktop-first Customer App combines a fictional agency workspace with the Basic → Pro upgrade runtime. The demo uses Supabase Auth and PostgreSQL for billing context, a simulated checkout, verified callbacks, and persisted subscription and activation state. The earlier hosted Journey 1 walkthrough covers the quote, payment and activation recovery. [Journey 1 test evidence](../../docs/11-live-demo/test-evidence.md#human-uat--journey-1--17-december-2026-ict)

## Run locally

From this directory, use Node `>=22.13`, then run `npm ci` and `npm run dev`. The settings in [.env.example](.env.example) list the server-side inputs for the configured demo. Use owner-only local settings and synthetic credentials. The fictional preview is available with demo billing disabled. [Deployment preflight](../../docs/11-live-demo/deployment-guide.md)

Run `npm run typecheck`, `npm test`, `npm run test:ui` and `npm run build` to verify the application.

## Scope and release status

- Pricing and the plan catalogue follow the BA baseline. The demo payment processor uses simulated outcomes and never requires real card data.
- The existing AP Support panel uses authorized workspace facts and Gemini when server settings are configured. The model was verified on six fictional questions. [Model evaluation](../../docs/11-live-demo/ap-support-runtime.md) · [Request observability](../../docs/11-live-demo/ap-support-observability.md)
- Local Grafana is the operator dashboard. The standalone System Explorer is historical. [Observability decision](../../docs/10-implementation/j1-observability-impact-assessment.md)
- Downgrade impact and recurring-payment recovery availability are read-only. Scheduled execution and recurring recovery remain later milestones. [Implementation scope](../../docs/10-implementation/implementation-scope.md)
- Release 1 was accepted and frozen. The public deployment shows sample workspace and plan data in read-only mode. [Live ApproveFlow showcase](https://approveflow-subscription-spec-web.vercel.app/plans)
