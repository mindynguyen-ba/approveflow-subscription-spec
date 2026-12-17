# AP Support · Local runtime verification

17 December 2026 ICT · **Local API, authorization and browser PASS. Real Gemini NOT RUN.** [Local HTTP and browser evidence](evidence/ap-support/local-http-browser.json)

## 1) Goal

The existing AP Support panel answers product questions using approved guidance and current plan facts the signed-in user may read. Completion requires a response from the real model using a synthetic demo account.

## 2) Role in pipeline

The existing chat sends a request to `/api/support`. The endpoint checks the request origin and the Supabase session, resolves the workspace through the existing billing authorization, and asks Gemini for a plain-text response. The app sends no subscription mutation or tool definitions.

## 3) Input

An authenticated session, up to seven recent conversation messages, and the server-only `GEMINI_API_KEY` for the demo project. The server chooses the same `studio-agency` workspace as the Customer App. It sends only the current plan label, four approved entitlement fields, and two billing capability flags as workspace context. It does not forward workspace or subscription identifiers, personal details, usage, quotes or payment records.

## 4) Output

| Check | Result |
| --- | --- |
| Type check, production build and regression | **PASS**. Web 20/20 and UI 16/16. |
| Local API, permissions and browser | **PASS**. With real local Supabase and a controlled provider response, the browser displayed a reply grounded in authorized Pro plan data. An anonymous request returned 401, a foreign origin returned 403, and the restricted account returned 403. |
| Provider boundaries | **PASS** in tests. Key-backed request construction, field allowlist, incomplete response handling and quota behavior. |
| Real model access, quota and response | **NOT RUN**, pending the demo API key. |

## 5) Core logic

Resolve membership before contacting the model. Build the context from approved product guidance and typed fields of the authorized subscription, then pass the generated plain-text reply to the existing panel. Discard blocked or incomplete answers.

## 6) Dependencies

The local Customer App billing runtime, Supabase Auth and the existing workspace subscription context, plus a Gemini authorization key with access to `gemini-3.5-flash-lite`. Configure the key server-side only. [Gemini model and API](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) · [Key configuration](https://aistudio.google.com/docs/api-key)

## 7) Failure modes

Missing credentials, an unavailable model, a timeout, or an invalid model reply uses the current retryable error. The local process permits six model calls per account and 24 total per minute. This limit is local to one process. Existing sign-in and sign-out reload the app and clear its in-memory conversation.
