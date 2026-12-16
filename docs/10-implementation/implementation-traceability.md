# Implementation traceability

| Story | Runtime status | Verification |
| --- | --- | --- |
| US-01 | API-01 and BR-AUTH-01 expose plan and usage to active agency members. Owners and Billing Admins can manage billing. Guests and other workspaces are denied. | Prior HTTP evidence covers Owner/Billing Admin, guest and tenant isolation. The new member UI test passed. The member API change awaits a fresh sandbox run. |
| US-02 | Basic → Pro quote with a 15-minute expiry, paid-member count and demo Billing totals. | HTTP quote, no request or payment before confirmation, same-tier and overdue blocks, expiry and membership drift. |
| US-03 | API-03/05/06 and EX-UPG-03/04 cover checkout, signed payment, status and retry on the same request. The activation retry key is scoped to that request. | Earlier 47-check HTTP run, browser retry through Pro, persisted events and SQL-01–05. Current signature guard and activation UI tests pass. Fresh persistence and concurrency checks are pending. |
| US-04 | Read-only downgrade impact preview. | No scheduling or cycle-end execution evidence. |
| US-05 | Runtime pending. | UAT-06 NOT RUN. |
| US-06 | Read-only recovery availability view and overdue eligibility guard for upgrade. | Recurring collection, restriction and restoration NOT RUN. |

See [overnight results](../11-live-demo/overnight-progress.md), [prior sandbox evidence](../11-live-demo/basic-to-pro-verification.md) and the [canonical spec cards](../../spec-cards/README.md).
