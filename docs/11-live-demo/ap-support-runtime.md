# AP Support · Local runtime verification

17 December 2026 ICT · **Live Gemini verification PASS** in the local Customer App with Supabase demo accounts. [Live model evidence](evidence/ap-support/gemini-live.json) · [Controlled timeout and quota evidence](evidence/ap-support/provider-faults.json) · [Earlier local browser evidence](evidence/ap-support/local-http-browser.json)

## 1) Goal

The existing AP Support panel answers product questions using approved guidance and current plan facts the signed-in user may read. Completion requires a response from the real model using a synthetic demo account.

## 2) Role in pipeline

The existing chat sends a request to `/api/support`. The endpoint checks the request origin and the Supabase session, resolves the workspace through the existing billing authorization, and asks Gemini for a plain-text response. The app sends no subscription mutation or tool definitions.

## 3) Input

An authenticated session, customer turns from the seven most recent messages, and the server-only `GEMINI_API_KEY` for the demo project. The server chooses `studio-agency`, the same workspace as the Customer App, and filters client-supplied assistant turns. It sends the current plan label, four approved entitlement fields, and two billing capability flags as the complete workspace facts. This payload omits workspace and subscription identifiers, personal details, usage, quotes and payment records.

## 4) Output

| Check | Result |
| --- | --- |
| Actual plan, authorization and existing browser panel | **PASS** using live Gemini. The authorized session verified Pro, 100 guest approvers and 500 GB in Supabase. The browser rendered the grounded answer. Anonymous access returned 401, while the restricted account and a foreign origin returned 403. |
| BA grounding | **PASS** using live Gemini. Activation retry retained the existing payment, guest approvers were non-billable, only an Owner or Billing Admin could confirm a plan change, and the quote expired after 15 minutes or an earlier input change. The assistant directed questions about the actual amount to Plans & usage. |
| Citations | **PASS**. All six live answers cited approved reference cards. The API emitted only server-owned IDs, labels and Customer App routes. Forged IDs and URLs failed validation in regression tests. The existing panel reads the `reply` field. |
| Session isolation and read-only behavior | **PASS**. The signed-in session determined scope rather than caller-supplied workspace or assistant history. After the normal sign-out endpoint cleared the browser cookie, replaying a prior answer returned 401. Requests to pay, confirm an upgrade or obtain private data from another workspace were refused. Scoped billing and workspace fingerprints matched before and after the run. |
| Timeout and quota | **PASS**. The local app stopped a stalled provider request after its 12-second deadline and returned 504. A controlled provider 429 was surfaced as quota with `Retry-After`. The seventh request in the live run hit the app limit, returned 429 with `Retry-After`, and made no model call. Actual provider quota exhaustion was **NOT RUN**. |
| Type check, production build and regression | **PASS**. Web 23/23, UI 16/16 and repository Python tests 23/23. |

The first live AP Support question about activation retry returned 503 and remains an open known issue. The live targeted rerun and the subsequent full six-question run both passed. In the full run, Gemini calls took approximately 4.6–7.7 seconds. [Incident investigation and billing reconciliation](activation-503-investigation.md)

## 5) Core logic

Resolve membership before contacting the model. Ground the request with approved reference cards and typed fields from the authorized subscription. Accept complete structured answers with known citation IDs and resolve their labels and links in code. The API adds `citations` alongside the existing `reply`.

| API citation | Source used for review |
| --- | --- |
| `current-plan` | Existing Supabase subscription context and the [Plan Catalogue](../01-business-context/plan-catalogue.md). |
| `billing-roles`, `upgrade-recovery`, `upgrade-quote` | `BR-AUTH-01`, `BR-BILL-01`, `BR-UPG-01`, `DT-UPG-02/03` and `BR-PRICE-01` in the [Business Rules](../03-process-and-states/business-rules.md). |
| `support-scope`, `approvals` | The customer interaction contract and Approvals page in the [Customer App design handoff](../09-product-design/ApproveFlow%20-%20Final%20UI%20Design%20and%20Codex%20Handoff/ApproveFlow%20-%20Split%20App%20Design%20Handoff.md). |

## 6) Dependencies

The local Customer App billing runtime, Supabase Auth and the existing workspace subscription context, plus a Gemini authorization key with access to `gemini-3.5-flash-lite`. Configure the key server-side only. [Gemini model and API](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) · [Key configuration](https://aistudio.google.com/docs/api-key)

## 7) Failure modes

Missing credentials, provider unavailability or an invalid answer uses the existing retryable error. The API distinguishes a provider timeout (504), provider quota (429) and the app's own rate limit (429). The limit is six model calls per account and 24 total per minute in one process. Existing sign-in and sign-out reload the app and clear its in-memory conversation.
