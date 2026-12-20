# Basic → Pro runtime verification

> **Historical.** Local runtime verification from the development phase. [Release 1 portfolio status](../../README.md#release-1--live-portfolio)

16 December 2026 ICT · `feat/live-demo` · working tree based on `fc4d4b6`

For the later hosted PostgreSQL and Auth verification, see [Day 1 Hosted Backend Integration and Journey 1](test-evidence.md#day-1-hosted-backend-integration-and-journey-1). This runbook records the local Supabase execution.

The Customer App is the active implementation. The 16 December scope update replaces the standalone Explorer delivery in the archived design handoff. The Customer App retains its approved workspace and AP Support UI. Technical evidence comes from local HTTP responses, runtime logs and Supabase. [Approved Customer App design package](../09-product-design/ApproveFlow%20-%20Final%20UI%20Design%20and%20Codex%20Handoff/README%20-%20START%20HERE.md)

## Observed runs

| Scenario | Persisted result | Correlation ID |
| --- | --- | --- |
| Basic → Pro succeeds | One successful payment and one applied activation. Pro context exposed 19 entitlements. | `dd5684e4-11ce-44de-825c-798f89a22d8f` |
| Payment fails and is retried | Basic stayed active after failure. A second attempt succeeded on the same request and activated Pro. | `1c229221-72da-4df9-bb41-da0f826c0b58` |
| Activation fails after verified payment | Basic stayed active. Activation retry applied Pro using the original successful payment. | `3dd9b5ec-a5ad-4aea-9e37-38a26c091f32` |
| Browser reviews quote, then retries payment | AP Support kept its draft across the quote navigation. Checkout used a separate sandbox surface. The same request displayed Basic after failure and Pro after retry. | `0d9c74ed-c120-41fa-a25b-69345fbaa571` |

The 47-check HTTP run also covered authentication, workspace/member/guest denial, overdue and same-tier blocks, quote expiry and membership drift, concurrent confirmation, rejected signatures and mismatched payments, provider transaction uniqueness and idempotent replay. Canonical SQL-01 through SQL-05 each returned zero invalid rows. The database allowed the application role to append evidence while denying its ability to update the event table. The anon and authenticated roles lacked permission to read that table. [HTTP results, SQL counts and persisted events](evidence/basic-to-pro.json) · [Correlated runtime logs](evidence/basic-to-pro-runtime.jsonl)

The complete HTTP and SQL suite passed before the final raw-body signature hardening. The browser failure, retry and successful payment exercised the hardened callback path afterward. A second full suite invocation was blocked before execution because automatic approval review reported that the workspace was out of credits.

The final working tree passed the repository validator, 23 Python tests, TypeScript typecheck, 12 catalogue tests, 9 workspace UI tests and the production build. The local Customer App was listening on port 3000. Supabase DB and Auth gateway were bound to loopback for verification.

## Local run

Use the local stack and keep the database and gateway on loopback. The evidence used Supabase PostgreSQL 17 and local Supabase Auth. The sandbox adapter calculated the quote and generated signed processor callbacks. Supabase persisted and served the resulting state. [Supabase local development](https://supabase.com/docs/guides/local-development)

From the repository root, with the local Supabase CLI and Docker engine available, start a fresh local verification stack and write its status to a private file.

```sh
python3 scripts/validate_repository.py
python3 -m unittest discover -s tests
npm --prefix apps/web ci
docker network create -o 'com.docker.network.bridge.host_binding_ipv4=127.0.0.1' approveflow-runtime-loopback
supabase start --network-id approveflow-runtime-loopback -x realtime,storage-api,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor
umask 077
export APPROVEFLOW_SUPABASE_STATUS_FILE="$(mktemp)"
supabase status -o json > "$APPROVEFLOW_SUPABASE_STATUS_FILE"
node apps/web/scripts/setup-local-billing.mjs
npm --prefix apps/web run dev -- --hostname 127.0.0.1 --port 3000
```

The network creation and fixture setup are first-run steps. The setup script preserves an existing local environment file and demo workspace. The account in `APPROVEFLOW_LOCAL_OWNER_EMAIL` and `APPROVEFLOW_LOCAL_OWNER_PASSWORD` in `apps/web/.env.local` opens the seeded Basic workspace at [Plans & Usage](http://127.0.0.1:3000/plans). Keep the local status export and environment file private. Verify Docker’s reported host bindings for the DB and gateway. The verification host required explicit 127.0.0.1 bindings for both services.

To run another verification without resetting existing fixtures, first apply the pending retry-key migration to the verified disposable local database. Set `APPROVEFLOW_DEMO_FAIL_FIRST_ACTIVATION_WORKSPACE` to an unused `uat-activation-…` slug on both the application process and script. Use the same local status export and the two existing synthetic identities from the ignored environment file. The verifier creates role-specific workspaces for those identities. [Current resume steps](overnight-progress.md#resume-local-journey-1)

```sh
APPROVEFLOW_DEMO_FAIL_FIRST_ACTIVATION_WORKSPACE=uat-activation-new-run node apps/web/scripts/verify-basic-to-pro.mjs
```

## Boundaries and remaining work

- The recorded runs cover the Basic → Pro sandbox path. Hosted Supabase, a real payment provider, deployment and product-owner acceptance remain outside this evidence.
- The UI presents the implemented upgrade conditions. Scheduled downgrade, cancellation, recurring payment recovery, 720-hour grace processing and runtime SQL-06–08 await their implementation milestones. The canonical UAT sign-off remains pending. [UAT baseline](../06-validation-and-uat/uat-specification.md)
- AP Support remains available across Customer App navigation. It presents the retryable unavailable response while its grounded model integration is pending.
- The local sandbox activates synchronously after committing the verified payment. A duplicate callback or manual retry can resume pending activation. Persistent background scheduling and operational recovery thresholds remain follow-up work. [Architecture](../10-implementation/technical-architecture.md)
