# Technical architecture

## Local runtime

The Customer App at `apps/web` serves the workspace UI and subscription API at [127.0.0.1:3000](http://127.0.0.1:3000). Supabase Auth validates the current session. PostgreSQL holds the canonical catalogue, workspace membership, subscription, change request, payment attempts, activation outcomes and append-only business evidence. The server uses a database role with explicit grants. Workspace membership and Owner or Billing Admin permissions are checked on the server.

The Basic → Pro quote is a signed, expiring draft from the demo Billing System. Confirmation rechecks eligibility, membership count, plan price and billing-cycle inputs. A subscription row lock serializes commands, with database uniqueness for an open request, payment, provider transaction and applied activation. Provider receipts and payment state commit before entitlement activation starts. Activation writes the new current plan and successful activation together.

The demo processor owns a standalone checkout page within the same app process and posts the HMAC-signed callback to `/api/webhooks/payment-results`. It uses a fictional payment reference. Recurring invoice recovery and scheduled downgrade are later runtime work. AP Support stays in the Customer App workspace layout and its model dependency currently returns an unavailable response.

HTTP responses and redacted logs carry request IDs and the correlation ID where available. The quote, payment and activation transitions write the same correlation ID to Supabase. See the [API contract](../05-data-and-integration/api-contracts.md), [SQL invariants](../05-data-and-integration/sql-invariants.md) and [verified run](../11-live-demo/basic-to-pro-verification.md).

The Product Owner selected Grafana OSS local for Journey 1 observability, superseding the standalone System Explorer. The [local dashboard and PostgreSQL read boundary passed verification](../11-live-demo/j1-grafana-local-verification.md). The [hosted access plan](j1-observability-impact-assessment.md) awaits separate authorization.

## Current API routes

| Contract | HTTP route | Result |
| --- | --- | --- |
| API-01 | `GET /api/workspaces/{workspace_id}/subscription-context` | Authorized plan and usage, including paid-member count. Open-change details and commands require Owner or Billing Admin. A workspace slug is also accepted for the demo UI. |
| API-02 | `POST /api/subscriptions/{subscription_id}/change-previews` | Signed Basic → Pro quote with a 15-minute TTL. |
| API-03 | `POST /api/subscriptions/{subscription_id}/change-requests` | One pending upgrade and demo checkout URL. Identical confirmation retries reuse the request. |
| API-05 | `POST /api/webhooks/payment-results` | Timestamped HMAC verification, attempt and amount matching, replay protection and dispatch to activation. |
| API-06 delivery route | `GET /api/change-requests/{change_request_id}` | Tenant-scoped upgrade and current plan status. |
| Upgrade retry routes | `POST /api/change-requests/{change_request_id}/payment-attempts` and `/activation-attempts` | Both accept an idempotency UUID. Payment retry replays the original checkout for that key. Activation retry reuses the verified payment and stores the key on its activation attempt. |

The local Billing adapter calculates time-based proration and rounds the new charge and remaining credit to whole VND. The demo VAT rate is a fixture setting and guest approvers are excluded from the paid member count. Supabase’s local configuration and the application’s server secrets belong in the local environment. Prices, quote expiry and idempotency rules trace to [US-02](../../spec-cards/US-02-preview-upgrade-quote.md) and [US-03](../../spec-cards/US-03-confirm-pay-activate.md).
