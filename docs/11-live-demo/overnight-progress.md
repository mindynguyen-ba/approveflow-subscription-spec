# Day 1 overnight progress

> **Historical.** Development and verification log from before Release 1 approval. [Release 1 portfolio status](../../README.md#release-1--live-portfolio)

Branch `feat/live-demo` · starting HEAD `fc4d4b60320a32703d41ce82d814328cfa043a1a` · 16 December 2026 ICT. The starting worktree had 41 modified, deleted or untracked entries, including UI, APIs, migrations, local fixtures, tests and delivery documentation. Treat those paths as pre-existing work.

## Hosted Backend Integration and Journey 1 Verification · 21:45 ICT

**Hosted Journey 1 PASS · review gate reached.** Run `666ccfe7` used real hosted Supabase Auth and PostgreSQL on the Free-tier ApproveFlow Demo project. An isolated production build served the approved Customer App on `127.0.0.1:3310` using the explicitly loaded hosted runtime profile, separate signing secrets, and simulated billing enabled only for that process. [Sanitized hosted preflight](evidence/hosted-j1-preflight.json) · [API and SQL run](evidence/hosted-j1-666ccfe7.json) · [Matched runtime logs](evidence/hosted-j1-666ccfe7-runtime.jsonl)

- **Fixtures and authorization PASS.** Provisioned two confirmed synthetic users and six Basic workspaces, including Studio Agency and separate payment, activation, guest, member, and overdue cases. The application used the restricted runtime login. Cookie sign-in, sign-out, member permissions and foreign-tenant rejection passed.
- **J1 and persistence PASS.** All 61 verifier HTTP checks and four process-restart readbacks passed. SQL-01–05 returned zero violations each. Four invalid writes were rejected and rolled back. After a paid activation failure, the same successful payment row was preserved with an attempt count of `1 → 1`. All verifier and restart request IDs and the internal sandbox callback matched structured backend logs.
- **Environment closeout.** The loopback process was stopped. Temporary operator credentials and generated sign-in passwords were removed. Hosted synthetic records were retained for review. Formal browser UAT, recurring recovery, scheduled downgrade, and Vercel deployment are NOT RUN. [Day 1 evidence](test-evidence.md#day-1-hosted-backend-integration-and-journey-1)

## Stage 2 resume · 03:35 ICT

**Local Journey 1 PASS · Full Day 1 PARTIAL.** Fresh run `68815627` executed at 03:33 ICT against the current production build. The prior checkpoints below record the initial attempts. [Fresh API, SQL and restart evidence](evidence/basic-to-pro-68815627.json) · [Matched runtime logs](evidence/basic-to-pro-68815627-runtime.jsonl)

| Stage | Fresh result |
| --- | --- |
| 2 · Sandbox and migration | PASS. The restricted shell reproduced `EPERM`. The authorized shell reached PostgreSQL 17.12 at `127.0.0.1:54322`; Auth returned HTTP 200 at `127.0.0.1:54321`. Docker confirmed both published bindings were loopback and belonged to `approveflow-live-demo`. `supabase migration list --local` showed only `20261216000200` pending. `supabase migration up --local` applied it. The ledger and unique retry-key index were confirmed, with the three plans and Studio Agency fixture still present. |
| 3 · Context and confirmation | PASS. Active Agency Member context returned 200 with billing actions withheld. Guest and foreign-tenant billing access, foreign-tenant status and checkout, and unauthorized quotes were rejected. Concurrent duplicate confirmation returned HTTP 201 and 200 with the same checkout. Changed payload with the same key returned 409. Replay after activation returned the original checkout. |
| 4 · Local production readiness | PASS. Fresh `npm --prefix apps/web run build` succeeded. The same Customer App ran temporarily on loopback port 3300 for verification and was stopped afterward. The existing demo continued on port 3000. Hosted preview was not run. |
| 5 · Payment and activation | PASS. Concurrent signed callbacks produced one `ACCEPTED` and one `DUPLICATE_CALLBACK`. Paid activation failure left Basic active. Retry applied Pro and preserved the same successful payment record with one attempt before and after. Repeating the retry returned the same response. The database rejected a duplicate activation key on the same request. |
| 6 · QA and evidence | PASS for this local API/SQL scope. Verifier completed 54 HTTP checks, SQL-01–05 returned zero invalid rows each, and four negative constraint probes passed. A fresh app process read all three requests back as `APPLIED` on Pro with the original correlation IDs. All 57 verifier and restart request IDs matched runtime logs. Repo validator, Python 23/23, typecheck, web 16/16, UI 11/11 and build passed. |

| Fresh scenario | Correlation ID | Persisted outcome |
| --- | --- | --- |
| Basic → Pro | `4cc25c4a-6ac9-40fa-acf5-5ebf25e2025e` | One successful payment, one applied activation. |
| Payment failure → retry | `53afadab-4bc7-4c29-bf15-770ced06603d` | Failed and successful attempts on the same request. |
| Paid activation failure → retry | `1e3daaf6-468f-46f8-9f32-42adbef4d663` | Failed and applied activations. Payment `cccda118-d88b-4de7-87d6-dcd837323921` remained the only attempt. |

The verifier created fresh synthetic workspaces using existing local test accounts. Payment processing and the first activation failure were simulated. The database, Auth, HTTP routes and persistence checks ran locally. Existing data was preserved. Formal browser UAT, SQL-06–08, hosted Supabase, Vercel preview and Gemini remain unverified. The worktree is ready for review before any commit, push or deployment.

## Initial overnight checkpoints

## 0 · Reconcile scope · PASS with external dependencies pending · 02:40 ICT

- Reviewed repo instructions, the overnight execution spec, canonical US-01–03, pricing, roles, API, lifecycle, SQL and UAT sources. The separately named Day 1 checklist was absent from the accessible local search. The supplied ZIP and extracted handoff contain seven files including the older Explorer PDF. Used the Customer App and AP Support boards and applied the overnight scope of one app on port 3000.
- READY · Node 26.5.0, npm 11.17.0 and installed web dependencies. `python3 scripts/validate_repository.py` passed; Python 24/24, web typecheck, web unit 12/12 and UI 9/9 passed at baseline. No dependency reinstall needed.
- BLOCKED_ENV · listeners exist on loopback 3000, 54321 and 54322. The configured app/Auth/DB URLs point to loopback. The shell returned EPERM connecting to each service and cannot read the Docker socket. Supabase CLI exists in a prior temporary, project-specific npm install. The repository has pre-existing 02:02 ICT evidence for 47 HTTP checks, three correlated persisted runs and SQL-01–05. This earlier run is distinct from overnight verification.
- BLOCKED_HUMAN · hosted Supabase target and migration approval, Vercel preview access and Gemini authentication/model/quota. `.env.local` is ignored. Environment was inspected for names and loopback targets only.
- Checkpoint · this file. Next: browser and UI verification, then address runtime gaps found by comparison with the BA baseline.

## 1 · Customer UI · PARTIAL · 02:42 ICT

- Reviewed the approved quote, outcome and AP Support PDF boards. Existing Customer App has Plans & Usage, quote, checkout and status; no Explorer frontend is present.
- Browser at `http://127.0.0.1:3000/plans` showed the restricted billing state for the existing session. AP Support opened there, retained a fictional draft after navigating to All Content, and returned focus to the launcher on close. At 390 px the document measured 390 px wide with no page overflow.
- No local code edits in this stage. Full authenticated upgrade UI is pending a fresh run with the existing synthetic billing identities. Next: verify sandbox gate and fix role/context behavior.

## 2 · Sandbox schema and fixtures · PARTIAL · by 03:23 ICT

- Reviewed the pre-existing catalogue/seed and `20261216000100_upgrade_runtime.sql`. The runtime defines synthetic workspaces, memberships, subscription/usage, confirmed quote snapshot, SCR, invoice, payment, receipts, activation and insert-only event access. The historical run verified canonical SQL-01–05 and event-table privileges.
- The fresh shell preflight returned EPERM for the local database and Docker socket. No new migration, seed, account or reset ran. The earlier evidence reached an already provisioned PostgreSQL/Auth sandbox. This run cannot independently establish write isolation at the target.
- Next: retain the existing schema and make the verifier use already provisioned synthetic identities. Fresh database constraint checks remain pending.

## 3 · Session, context, quote and confirm · PARTIAL · by 03:23 ICT

- Updated the server context query/types and customer UI for US-01 and BR-AUTH-01. Active Agency Members can view plan and usage with billing actions withheld. Owners and Billing Admins keep authorized actions. Guests and other tenants remain denied. The signed Supabase Auth token and database membership remain authoritative.
- Replays of a confirm or payment-retry key return the original checkout response. Status reads continue to report live state. The verifier now uses the two existing synthetic identities and role-specific fixture workspaces. It asserts changed-payload conflict, replay after activation, guest exclusion, cross-tenant status/checkout denial and concurrent callbacks.
- Changes · `billing-types.ts`, `upgrades.ts`, `Workspace.tsx`, `SubscriptionPages.tsx`, UI tests and the two local billing verifier files. Typecheck and UI 10/10 passed; both verifier modules passed syntax checks.
- Fresh HTTP/SQL run stopped at the read-only preflight with `EPERM 127.0.0.1:54322`. No fixture writes or sign-in calls were attempted. Next: production build and isolated route-handler checks.

## 4 · Preview readiness · PARTIAL · by 03:23 ICT

- `npm --prefix apps/web run build` passed on Next.js 16.5.1, including the workspace catch-all, billing API, support API and sandbox checkout. Existing app remains on port 3000. No Vercel configuration was applied.
- Hosted preview NOT RUN. The human checklist is in the handoff below.

## 5 · Verified payment and activation recovery · PARTIAL · 03:23 ICT

- Added durable per-request activation retry keys in `20261216000200_activation_retry_idempotency.sql`. A customer can retry paid activation while the request is pending or failed. The command uses the already verified payment, and the UI pauses polling while the retry is in flight.
- Added four billing route tests for missing sessions, wrong browser origin, unsigned/stale signatures, byte-level tampering and malformed signed bodies. The UI test covers paid activation failure, no checkout/payment retry, and the server's applied outcome. The first UI run matched the success text in two elements. Targeting the heading fixed the test and the rerun passed.
- The verifier now checks concurrent callbacks, attempts and events with the same correlation ID, same-key replays, restricted access, and negative constraints for current subscription, open SCR and exclusive payment parent. Fresh database execution remained blocked at read-only preflight on two invocations.
- Files · billing route and service, `UpgradeFlow.tsx`, retry-key migration, verifier, `billing-boundaries.test.ts`, UI tests and the existing npm test command. The new migration still needs to be applied and exercised locally.

## 6 · QA and handoff · PARTIAL · 03:23 ICT

| Check | Current result |
| --- | --- |
| `python3 scripts/validate_repository.py` | PASS |
| `python3 -m unittest discover -s tests` | 23/23 PASS. The final worktree has the HEAD validator tests. The initial snapshot included one extra local test and ran 24/24. That change occurred outside this pass. |
| `npm --prefix apps/web run typecheck` | PASS |
| `npm --prefix apps/web test` | 16/16 PASS, including four billing boundary tests |
| `npm --prefix apps/web run test:ui` | 11/11 PASS |
| `npm --prefix apps/web run build` | PASS, Next.js 16.5.1 |
| `node --check` on both billing verifier modules · `git diff --check` | PASS |
| Browser on port 3000 | PASS for the sign-in gate, AP Support across Plans and All Content, draft retention, close/focus and viewport width of 1536 and 390 px. No Explorer navigation appeared on Plans. |
| Fresh local migration, PostgreSQL persistence, callback concurrency, SQL-01–05 and authenticated browser journey | NOT RUN. The verifier stopped at `connect EPERM 127.0.0.1:54322`. |
| Restart persistence, production-server smoke for this build, UAT-01–09, SQL-06–08, Vercel preview, hosted Supabase and Gemini | NOT RUN |

**Local Journey 1: PARTIAL for the current worktree. Full Day 1: PARTIAL.** The earlier PostgreSQL run is available below. The overnight route/UI tests and build were executed on the current code.

| Prior database-backed run at 02:02 ICT | Correlation ID | Result |
| --- | --- | --- |
| Basic → Pro | `dd5684e4-11ce-44de-825c-798f89a22d8f` | One successful payment, one applied activation and 19 Pro entitlements. |
| Payment failure → retry | `1c229221-72da-4df9-bb41-da0f826c0b58` | Failed and successful attempts on the same SCR. Basic stayed active after failure and Pro followed verified activation. |
| Paid activation failure → retry | `3dd9b5ec-a5ad-4aea-9e37-38a26c091f32` | Basic stayed active after activation failed. One paid attempt supported the failed and applied activations. |

The earlier suite recorded 47 HTTP checks and zero invalid rows for SQL-01–05. It used real local PostgreSQL and Supabase Auth with fictional fixtures. Billing quotes, processor callbacks and the forced activation failure were simulated. [Historical HTTP, SQL and events](evidence/basic-to-pro.json) · [Sanitized server logs](evidence/basic-to-pro-runtime.jsonl)

### Resume local Journey 1

Stage 2 is complete on the existing sandbox. To reproduce the run, reuse the disposable Supabase project `approveflow-live-demo`, its loopback DB `127.0.0.1:54322`, Auth gateway `127.0.0.1:54321` and the existing synthetic Owner and browser identities. Verify the container target and migration history locally before any writes. Use an authorized shell with loopback access. If the stack needs starting, use the local-only startup instructions in the [runtime runbook](basic-to-pro-verification.md#local-run).

After confirming the target is the disposable local stack, use a local shell with loopback access. Run from the repository root. The slug must be unused and the two terminals must use the same value.

```sh
supabase migration up --local
export APPROVEFLOW_DEMO_FAIL_FIRST_ACTIVATION_WORKSPACE=uat-activation-morning-1
npm --prefix apps/web run dev -- --hostname 127.0.0.1 --port 3000
```

If port 3000 is already serving the demo, restart only that project process to pick up the new slug. In a second terminal:

```sh
umask 077
export APPROVEFLOW_SUPABASE_STATUS_FILE="$(mktemp)"
supabase status -o json > "$APPROVEFLOW_SUPABASE_STATUS_FILE"
export APPROVEFLOW_DEMO_FAIL_FIRST_ACTIVATION_WORKSPACE=uat-activation-morning-1
node apps/web/scripts/verify-basic-to-pro.mjs > /tmp/approveflow-day1-current.json
```

The verifier signs in with the existing synthetic identities in `apps/web/.env.local`, seeds isolated fixture workspaces, exercises API-01/02/03/05/06, then compares the SQL and event rows. An empty output file after a nonzero exit is a failed run. Save the successful JSON and matching sanitized API logs only after checking the exit status and assertions.

Open [Plans & Usage](http://127.0.0.1:3000/plans) with a synthetic billing owner whose workspace still starts on Basic. Review Pro, confirm the unexpired quote, and use sandbox checkout. Verify Basic persists before the callback, Pro appears after activation, and reload preserves the outcome. For the failure case, use the verifier's isolated workspace. Confirm the paid attempt ID is unchanged after Retry Activation, then restart the app and re-open status to verify persistence. The pre-existing Studio Agency fixture may already be on Pro. Use an approved fresh synthetic Basic fixture if needed.

### Human-only actions

1. Provide the standalone Day 1 checklist or its location so its remaining criteria can be reconciled. This run used the supplied overnight stages and canonical BA sources.
2. Review the current working tree and confirm the isolated local target if a different workstation or sandbox is needed. Existing local synthetic accounts suffice for the verifier. Account creation or credential changes require approval.
3. After local J1 passes, authorize the reviewed commit and push if desired. For hosted testing, select the exact dedicated demo Supabase project, authorize migration and seeding there, and approve a Vercel branch preview rooted at `apps/web`. In an incognito window verify sign-in, Basic context, quote and tenant isolation on the resulting preview URL.
4. Configure server values through the approved environment. Names from the contract are `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `APPROVEFLOW_DATABASE_URL`, `APPROVEFLOW_APP_ORIGIN`, `APPROVEFLOW_DEMO_BILLING`, `APPROVEFLOW_QUOTE_SECRET`, `DEMO_CALLBACK_SECRET` and `APPROVEFLOW_DEMO_VAT_BPS`. The forced activation workspace and two synthetic sign-in pairs are local fixture configuration. [Environment contract](../../apps/web/.env.example)
5. Authorize Gemini project/model access and provision `GEMINI_API_KEY` server-side. Verify model availability and quota, then send one fictional smoke prompt. AP Support currently returns its unavailable state.
6. Resolve OPEN-CR-01/02 and OPEN-OPS-01 if automated expiry, activation backoff/escalation or payment reconciliation is required. Those decisions determine whether a request stays open for manual recovery or can eventually close. [Canonical state model](../03-process-and-states/state-transition-models.md) · [Exception matrix](../03-process-and-states/exception-matrix.md)

### Review state

This pass changed the billing API and service, billing context type, `SubscriptionPages.tsx`, `Workspace.tsx`, `UpgradeFlow.tsx`, two verifier modules, web test scripts and tests, the additive retry-key migration and the Day 1 delivery docs. Other working-tree changes and the earlier evidence were already present or appeared independently during the run. The canonical baseline, source manifest, original assets, spec cards and PoC have no diff. No local database mutations, account creations, billing changes, remote migrations, commit, push, PR or deployment occurred in this pass. No secret values are included in the report. J2/J3 implementation and formal UAT remain separate from the Basic → Pro slice.
