# Local run and deployment preflight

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

## Task 1 provider preflight

| Provider | Verified | Account check pending |
| --- | --- | --- |
| Supabase | Reviewed the local project config, catalogue migration and seed with three plans and 57 entitlements. The dashboard required sign-in. | Confirm a dedicated demo project, project access and the database target before applying any migration. [Supabase environments](https://supabase.com/docs/guides/deployment/managing-environments) |
| Vercel | The Next.js production build passed locally. The dashboard required sign-in. | Confirm the GitHub repository connection, `apps/web` as the project root, a supported Node version satisfying `>=22.13`, and a branch preview. [Vercel project roots](https://vercel.com/docs/monorepos) · [Supported Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) |
| Gemini | Google documents stable `gemini-3.5-flash-lite` as a candidate for the read-only AP Support. AI Studio required sign-in. | Verify the chosen model is returned by the authenticated Models API, run a short smoke prompt using fictional input, and check model RPM, input TPM and RPD for the selected demo project. [Model](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) · [Models API](https://aistudio.google.com/api-reference/models) · [Rate limits](https://aistudio.google.com/docs/rate-limits) |

The local checkout has an ignored sandbox environment. Hosted project access, Vercel preview and Gemini quota are **NOT RUN**. The local app build passed on 16 December. Use the [overnight runbook](overnight-progress.md#resume-local-journey-1) to verify the new migration and current runtime before external work. Configure secrets directly in the ignored local file or the approved provider's settings.

## Next deployment phase

- Create a dedicated **demo-only** Supabase project (no real customer data). Review migrations before execution; apply with authorized CLI/database access. Check RLS, constraints and isolation. Do not expose service-role credentials.
- Create a Gemini API key in the user's own account and configure it server-side. Verify model availability, quota and response safety. Never send keys via chat or commit them.
- Import the existing GitHub repository into Vercel. Project root: `apps/web`. Use preview deploy for feature branch; confirm npm lockfile and build. Configure server environment variables in Vercel's interface. If spec retrieval reads repo docs outside the application root, explicitly package reviewed sources in the server build.
- No real payment provider or card details. Use test-only simulated adapters and protected callback controls. Rate-limit AP Support and demo actions; do not publish until isolation and reset have been checked.
- Verify actual URL and execute UAT after backend integration, then record evidence.

Environment names are documented in [example](../../apps/web/.env.example); no secrets are included. All provider provisioning/deployment remains pending. Confirm free-tier terms and quotas in the user's actual provider accounts.
