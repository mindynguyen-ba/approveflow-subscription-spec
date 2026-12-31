# Daily health check · ApproveFlow Demo

## 1) Goal

Check the public showcase, its server router and hosted Postgres once daily at **01:17 UTC / 08:17 Vietnam**. Consider monitoring active only after configuration, merge into the default branch and a successful GitHub run. Confirm scheduling separately.

## 2) Role in pipeline

The [workflow](../../.github/workflows/daily-health-check.yml) runs independently of deployment. One Ubuntu job checks out only the [probe script](../../scripts/daily-health-check.mjs) with read access. Three independent HTTPS GETs run concurrently. Runs cannot overlap and each job has a five-minute limit. The job writes only a GitHub Job Summary and relies on native failure notifications.

## 3) Input

In the demo project's Supabase dashboard, confirm the project reference and copy its project URL and **publishable** key. In GitHub, go to **Settings → Secrets and variables → Actions**.

| Setting | Location | Value |
| --- | --- | --- |
| `SUPABASE_URL` | Variables → New repository variable | Required. `https://<20-character-project-ref>.supabase.co` without a trailing slash |
| `SUPABASE_PUBLISHABLE_KEY` | Secrets → New repository secret | Required. Matching [publishable key](https://supabase.com/docs/guides/getting-started/api-keys) beginning with `sb_publishable_`. Only sent to Storage in the `apikey` header |
| `APPROVEFLOW_APP_ORIGIN` | Variables → New repository variable | Optional. Defaults to `https://approveflow-subscription-spec-web.vercel.app`. Use only a reviewed public Vercel origin with no path |

Keep runtime, administrative and Grafana credentials out of Actions. Leave grants and RLS unchanged. Confirm both Supabase settings point to the demo. A valid pair from another project could pass.

## 4) Output

1. Watch the repository. In [GitHub notification settings](https://github.com/settings/notifications), choose **System → Actions → Email**, select **Only notify for failed workflows** and save. [Notification setup](https://docs.github.com/en/subscriptions-and-notifications/how-tos/managing-github-actions-notifications)
2. Confirm the owner is the last user to change the cron expression. GitHub routes [scheduled notifications](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) to that user. If different, have the owner make the schedule edit before relying on email. Manual notifications go to the initiator.
3. After merge, open **Actions → Daily health check → Run workflow**. Select the default branch (`feat/live-demo` at review). Check that the job actually ran, all three rows say PASS, response times are present and the overall result is PASS. Verify a matching filtered bucket GET in the intended project's Storage logs if available.
4. After the next 08:17 Vietnam slot, filter runs by **event = schedule**. Check the branch, UTC and Vietnam timestamps, all three rows and retry counts again. A manual run alone cannot verify scheduling or email delivery.

Each row shows the last attempt's latency including body validation, HTTP status if available, retries, reason and recovery. FAIL means an attempted check failed. UNVERIFIED means configuration prevented a check. Either exits 1. A failed check takes precedence over an unverified one.

## 5) Core logic

| Surface | Evidence required |
| --- | --- |
| [Frontend](https://approveflow-subscription-spec-web.vercel.app/plans) | HTTP 200 HTML with the ApproveFlow title, read-only label and Plans & usage text. Redirects and known error pages fail. |
| [Backend router](../../apps/web/src/app/api/%5B...billing%5D/route.ts) | GET `/api/monitoring-probe` exercises the existing Next.js catch-all. Only its exact 404 JSON contract with `ROUTE_NOT_FOUND` passes. It returns before billing logs or business code. Generic 404s and HTTP 200 error envelopes fail. [Showcase mode](../../apps/web/src/lib/server/showcase.ts) intentionally blocks billing. Protected API-01, payments and support remain untested. |
| Hosted database | GET `/storage/v1/bucket?limit=1&search=approveflow-health-<fresh UUID>`. Supabase's [listBuckets handler](https://github.com/supabase/storage/blob/d43d1b224c945df04f0d3647c895ec4aaeebb542/src/http/routes/bucket/getAllBuckets.ts) calls a [Postgres SELECT with search and LIMIT](https://github.com/supabase/storage/blob/d43d1b224c945df04f0d3647c895ec4aaeebb542/src/storage/database/pg.ts). The random filter avoids retrieving bucket metadata. Only HTTP 200 JSON `[]` passes. This checks Storage's database path under RLS. It cannot verify billing tables or the app's pooler. [Catalogue access is revoked for anon](../../supabase/migrations/20261215000100_plan_catalogue.sql). |

All requests carry `User-Agent: ApproveFlow-HealthCheck/1.0` and `X-Monitoring-Source: github-actions`. Where headers are available, filter these requests into a synthetic series and exclude them from user counts. Provider totals may include them. The probe never runs browser analytics, emits business or audit events, or changes dashboards. API and database requests use fresh query strings, bypass caches and reject reported cache hits. No response bodies enter logs, artifacts, commits or Supabase result tables.

## 6) Dependencies

GitHub Actions, the runner's Node.js, Vercel and the existing Supabase Storage API. No package install, local machine or observability service is required. Run mock tests locally with `node --test tests/daily-health-check.test.mjs`.

Budget about 30–31 runner minutes per month if each daily job takes a minute, at most 155 for 31 full timeouts, excluding manual runs. [Standard public-repository runners are free](https://docs.github.com/en/actions/concepts/billing-and-usage). Expect 90–93 HTTP requests per month including 30–31 database checks before retries. Provider quotas still apply.

## 7) Failure modes

- Each attempt has 12 seconds. Transient connection errors, timeouts, 429 and selected 5xx responses receive up to three retries after 1, 2 and 4 seconds. Check Vercel routing, access, content changes or provider status before rerunning. A cold start or network issue can trigger a false alarm. A daily sample misses short outages.
- For configuration or authentication failures, verify settings, deployment access and Storage availability. If anonymous listing is denied, stop and review a separate least-privilege probe with the owner. Do not open table access.
- A database failure may come from Storage, networking or Postgres. Check the [Supabase dashboard](https://supabase.com/dashboard) first. If paused, select the correct organization and project, choose **Resume project**, confirm, wait for readiness and rerun. Follow the dashboard recovery options if resume is unavailable. [Free projects with low activity over seven days can pause](https://supabase.com/docs/guides/platform/free-project-pausing). Daily monitoring cannot guarantee prevention.
- [GitHub schedules](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) may be delayed or dropped and are disabled after 60 days of inactivity in public repositories. Missing runs generate no failure alert. Check the default branch and use **Actions → Daily health check → Enable workflow** if disabled.
- To stop, select **Actions → Daily health check → … → Disable workflow**. To remove, delete the workflow, script and mock tests via review and remove only settings dedicated to this check.
