# Implementation scope lock — Live demo

Use the existing repository and preserve the Confluence/Jira-derived BA baseline. The product baseline covers all three subscription journeys. The current implementation priority is the Basic → Pro upgrade. The Customer App is the sole frontend.

## In-scope target

| Journey | User stories | Required outcome |
| --- | --- | --- |
| J1 Self-Service Upgrade | US-01, US-02, US-03 | Current tier and valid action; authoritative quote (TTL 15m); explicit confirmation creates one SCR; verified payment; activate only after entitlement success; failed payment retry; activation retry without recharging; idempotent duplicates |
| J2 Scheduled Downgrade | US-04, US-05 | Usage impact, allow over-quota scheduling, cycle-end revalidation, cancel before effective date, retain data, soft enforcement, execution failure outcome |
| J3 Payment Failure Recovery | US-06 | Distinguish recurring invoice failure from failed upgrade; 30 days / 720 hours normal access; block new changes; hosted update reference, retries, restriction at expiry, restore only when required debt cleared, no double payment |

Baseline target: 3 epics, 6 stories, 40 AC, 34 FR, 12 BR, API-01–08, SQL-01–08 and 9 Must UAT scenarios. See [Scope & Metrics](../01-business-context/scope-and-metrics.md), [Story Index](../04-specifications/user-stories.md), [Spec Cards](../../spec-cards/README.md) and [UAT](../06-validation-and-uat/uat-specification.md).

## Boundary

- Product application: desktop-first agency shell with sample fictional Client Hub, Campaign, Project, Content, Strategy & Plan. These are design extensions, not baselined full CRUD requirements. For entitlement evidence, implement representative real resource writes/feature gates; additional content operations must be separately scoped.
- Subscription engine: actual server-side validation and transactional persistence are required for all three stories groups. Do not substitute frontend-only state.
- Billing/Payment/Notifications: simulated adapters in demo mode; keep the financial calculation boundary in a Billing System adapter and never accept real funds or raw payment credentials. Use explicit simulated verified callbacks.
- Verify subscription behavior with HTTP results, signed webhook responses, Supabase SQL and persisted events linked by correlation ID. AP Support is the read-only customer panel and follows its separate AI milestone.
- Out: real payment processing, annual billing, other currencies, native/mobile acceptance, enterprise SLAs, production-readiness claims, a full content management platform absent additional requirements.

## Definition of done for full live demo

All six story flows and exceptions implemented; 40 AC mapped to executed tests where evidence is available; SQL-01–08 return zero invalid rows on controlled scenario fixtures; nine Must UAT pass and actual results recorded; portfolio deployment accessible; no secrets committed, demo isolation/reset and access controls tested. If evidence is unavailable, mark NOT RUN rather than passing it.

## Task 1 source decisions

| Topic | Verified decision or follow-up | Source |
| --- | --- | --- |
| US-01 visibility | Owner and Billing Admin can see plan details, billing status, billing-level quotas, and SCR history. Agency Members discover entitlements through contextual feature and quota warnings. The local Story Index uses broader discovery wording. | [SUB-4](https://mindyworkflows.atlassian.net/browse/SUB-4) · [Scope / Role Matrix](https://mindyworkflows.atlassian.net/wiki/pages/229417) |
| Subscription actions | Owner and Billing Admin may initiate or confirm eligible changes, cancel an eligible scheduled downgrade, and perform payment recovery. The local US-06 index only lists Billing Admin. The live Jira story and role matrix include both roles. Runtime checks require authenticated workspace membership and server-side authorization. | [SUB-9](https://mindyworkflows.atlassian.net/browse/SUB-9) · [Scope / Role Matrix](https://mindyworkflows.atlassian.net/wiki/pages/229417) · [BR-AUTH-01](../03-process-and-states/business-rules.md) |
| Grace period | Start a 720-hour timer when the required invoice becomes `PAST_DUE`, per the decision log and resolved question. Jira `AC-REC-06.1` still says one calendar month. The Open Questions register still describes an older version of the decision log. Use 720 hours for the demo and flag the wording for source alignment. | [DEC-GRACE-01](https://mindyworkflows.atlassian.net/wiki/pages/229475) · [OQ-GRACE-01](https://mindyworkflows.atlassian.net/wiki/pages/360481) · [SUB-9](https://mindyworkflows.atlassian.net/browse/SUB-9) |
| Downgrade retention | `SQL-06` checks invoice and subscription consistency. Capture before/after resource and configuration evidence for downgrade retention under `AC-DOWN-04.7`. | [Catalogue](https://mindyworkflows.atlassian.net/wiki/pages/8192008) · [API/SQL](https://mindyworkflows.atlassian.net/wiki/pages/229453) · [SUB-7](https://mindyworkflows.atlassian.net/browse/SUB-7) |
| Requirements detail | Queried six Jira stories and found 40 acceptance criteria. The API spec defines business contracts and lists `API-06–08` without delivery-level routes or payloads. Map those details and schema decisions during backend design. | [Jira SUB-4–SUB-9](https://mindyworkflows.atlassian.net/issues/?jql=key%20in%20%28SUB-4%2CSUB-5%2CSUB-6%2CSUB-7%2CSUB-8%2CSUB-9%29) · [API contracts](../05-data-and-integration/api-contracts.md) |

The Customer App displays a fictional workspace persona. The upgrade runtime resolves the actual test session and role through Supabase Auth and workspace membership. See the [Basic → Pro verification](../11-live-demo/basic-to-pro-verification.md).
