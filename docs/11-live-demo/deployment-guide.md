# Local run and deployment preflight

## Historical release status · 18 December 2026 ICT

> **Historical · Pre-release snapshot.** The deployment gates below record the preparation stage. [Release 1 portfolio status](../../README.md#release-1--live-portfolio)

Journey 1 passed Human UAT-01–04 on the local Customer App connected to hosted Supabase. The demo migration and Grafana reader are verified on the existing hosted project. Gemini passed the separate six-question local evaluation. Use the Day 3 checklist for the release candidate, target environment, and approval gates. [Day 3 checklist](day-3-pre-release.md) · [Human UAT and PO decision](test-evidence.md#human-uat--journey-1--17-december-2026-ict) · [AP Support evaluation](ap-support-runtime.md)

## Local foundation (no account credentials required)

From repository root, run `python3 scripts/validate_repository.py` and `python3 -m unittest discover -s tests`. The validation utility has a narrow compatibility adjustment for generated web dependencies and npm package-name false positives; canonical baseline contracts and checks are retained. Then:

```sh
cd apps/web
npm ci
npm run typecheck
npm test
npm run test:ui
npm run build
npm start
```

Open http://localhost:3000 to review the production build with fictional data. Use `npm run dev` when editing the wireframe.

## Historical Task 1 provider preflight

| Provider | Verified | Account check pending |
| --- | --- | --- |
| Supabase | Reviewed the local project config, catalogue migration and seed with three plans and 57 entitlements. The dashboard required sign-in. | Confirm a dedicated demo project, project access and the database target before applying any migration. [Supabase environments](https://supabase.com/docs/guides/deployment/managing-environments) |
| Vercel | The Next.js production build passed locally. The dashboard required sign-in. | Confirm the GitHub repository connection, `apps/web` as the project root, a supported Node version satisfying `>=22.13`, and a branch preview. [Vercel project roots](https://vercel.com/docs/monorepos) · [Supported Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) |
| Gemini | Google documents stable `gemini-3.5-flash-lite` as a candidate for the read-only AP Support. AI Studio required sign-in. | Verify the chosen model is returned by the authenticated Models API, run a short smoke prompt using fictional input, and check model RPM, input TPM and RPD for the selected demo project. [Model](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) · [Models API](https://aistudio.google.com/api-reference/models) · [Rate limits](https://aistudio.google.com/docs/rate-limits) |

At Task 1, hosted project access, Vercel preview and Gemini quota were **NOT RUN**. The local app build passed on 16 December. The [overnight runbook](overnight-progress.md#resume-local-journey-1) preserves the earlier setup. Configure secrets directly in the ignored local file or the approved provider's settings.

## Deployment planning after Release Approval

- Confirm the chosen **demo-only** Supabase project, its migration ledger and fresh Basic fixture. Apply migrations only where the approved ledger requires them. Check RLS, constraints and isolation. Configure the scoped runtime role server-side.
- Configure the approved demo Gemini key server-side for the target environment. Verify model availability, quota and a fictional prompt there. Keep keys in the provider's secret settings.
- Import the existing GitHub repository into Vercel with `apps/web` as the project root. Use a protected preview and confirm the npm lockfile and build. Configure server environment variables in Vercel. AP Support bundles the approved reference cards in the server code and resolves current plan facts from the authenticated session.
- No real payment provider or card details. Use test-only simulated adapters and protected callback controls. Rate-limit AP Support and demo actions; do not publish until isolation and reset have been checked.
- Verify actual URL and execute UAT after backend integration, then record evidence.

Environment names are documented in the [example](../../apps/web/.env.example). Vercel deployment and preview verification remain pending. Confirm quotas for the target provider accounts.
