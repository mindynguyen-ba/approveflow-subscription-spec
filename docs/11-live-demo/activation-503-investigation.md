# AP Support 503 during Retry Activation verification

17 December 2026 ICT · **Known issue, open. Root cause undetermined.** The first 503 occurred when the verifier asked AP Support how to recover a hypothetical activation failure. Billing regression and the original hosted UAT-04 payment/state reconciliation passed. [Incident and Loki evidence](evidence/activation-503-investigation/incident.json) · [Billing HTTP and PostgreSQL evidence](evidence/activation-503-investigation/billing-rerun.json)

## Original failure

The first run started at 22:47:49 ICT and recorded `activation` → HTTP 503 from `POST /api/support`. The run only saved the scenario and HTTP status for the failure. It discarded backend stdout and stderr and saved neither the provider response nor a provider request ID. The support endpoint did not attach a business correlation ID. The original run's scoped workspace and billing snapshots matched before and after.

The configured Alloy spool selects `billing.http` records. Loki returned zero 503 records and zero mentions of `/api/support` in the first run's window. A prior billing request ID still resolved, confirming that the query could find captured records. The absence of an AP Support log provides no evidence about the historical provider response.

The earlier targeted live Gemini retry and the subsequent six-case run passed. In this investigation, provider HTTP 503 and provider HTTP 200 with an invalid citation produced the same AP Support response in controlled tests. Neither response contained an app request ID or business correlation ID. The historical 503 response cannot distinguish these causes or another upstream failure. [Live Gemini verification](ap-support-runtime.md)

## Billing reconciliation

| Scope | Request and correlation evidence | PostgreSQL outcome |
| --- | --- | --- |
| Original hosted UAT-04, read-only GET | HTTP 200 and matched backend/Loki request `66b2ed90-fa8e-474d-baa2-924ed34fc440`, correlation `300c0792-529f-4355-a367-521b382e859f`. The GET is a new observation of the original SCR. Loki had no matching record in the original UAT-04 activation window. | One SCR, one successful payment and provider transaction, one callback receipt, one `PAYMENT_VERIFIED` and one `ENTITLEMENTS_APPLIED` event. Activation attempts were `FAILED` then `APPLIED`. Final SCR `APPLIED`, plan `TIER_PRO`. The original callback outcome remained `ACTIVATION_FAILED` as required for replay. |
| Fresh local paid activation retry and replay | Retry and replay both HTTP 200. Request IDs `4c0ed7e3-d7f9-413b-84c7-02ade918e3b0` and `31c09bdb-737e-4c8f-bd5a-f925da2426f8` matched backend/Loki and SQL correlation `16568482-45d6-4178-93c1-492bc937d072`. Retrying payment after the verified charge returned HTTP 409. | The same successful payment remained before and after retry. The fixture replayed the callback under an alias event ID, creating two receipt rows for one provider transaction, one payment verification and one entitlement application. Final SCR `APPLIED`, plan `TIER_PRO`. |
| Fresh local interrupted activation recovery | The controlled payment-webhook lock test returned HTTP 500 and SQLSTATE `55P03`. Authorized retry returned HTTP 200, request `947d7d3d-1ab6-440e-8477-1cf12230232c` with correlation `0363c90b-d731-4401-9ac9-395d9c002dbc`, matching backend/Loki and SQL. Cross-workspace retry returned HTTP 403. | `ACTIVATION_PENDING` kept Basic and the successful payment. Recovery reused the same pending activation and payment. Final SCR `APPLIED`, plan `TIER_PRO`, with one verification and one application event. |

Local run `ca4d3d64` passed 65 HTTP checks with matching backend logs and 15 SQL checks. All five selected new records matched Loki by request ID, status and correlation ID when emitted. The tested demo runs showed one successful payment each and a consistent final plan.

The known issue stays open until an occurrence preserves the AP Support request identifier, failure branch and available provider request ID or status. Billing behavior and the hosted fixture were left intact. [Journey 1 hosted observability evidence](j1-grafana-hosted-verification.md)
