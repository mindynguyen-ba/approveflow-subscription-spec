# Release 1 · Local candidate and pricing decision

> **Historical.** Local candidate results and pricing decisions recorded before Release 1 approval. [Release 1 portfolio status](../../README.md#release-1--live-portfolio)

## 1) Goal

Prepare the Basic → Pro demo for explicit Release Approval. The Product Owner accepted the implemented prorated upgrade and existing billing-cycle policy, including the reconciled UAT-02 payment of 98,623 VND. Release remains **HOLD**.

## 2) Role in pipeline

Approved Journey 1 and local UI/UX review → clean candidate and regression → Release Approval → controlled preview smoke → release decision. [Day 3 checklist](day-3-pre-release.md)

## 3) Input

Code candidate `8511e49`, the historical Product Owner approval and successful UAT-02 payment, and the frozen Grafana baseline. The 98,623 VND payment was reconciled using the saved 190,842 VND Pro charge, 101,185 VND Basic credit and 8,966 VND Demo VAT. [Existing UAT and approval](test-evidence.md#human-uat--journey-1--17-december-2026-ict) · [UAT-02 payment record](evidence/j1-grafana-hosted/hosted-verification.json)

## 4) Output

The review screen shows the billable member count, prorated Pro charge, unused Basic credit, net before VAT, Demo VAT, total payable today and the existing billing-cycle end date. It explains that the current cycle continues through the upgrade. [Desktop](evidence/release-1-quote/upgrade-quote-desktop.png) · [Mobile](evidence/release-1-quote/upgrade-quote-mobile.png)

| Check | Result |
| --- | --- |
| Clean candidate | **PASS** Repository validation, Python 23/23, lockfile install, TypeScript, web 24/24, UI 23/23 and production build from an exported checkout of `8511e49`. The checkout contains all four Journey 1 migrations. |
| Quote review and retained billing cycle | **PASS** Desktop and 390 px mobile Chrome matched the displayed breakdown to the live local quote. Happy path, payment retry and activation retry ended in Pro with both original cycle timestamps, one SCR and one successful payment per fixture. These fresh fixtures had one paid member and were independent of historical Human UAT. [Browser and SQL assertions](evidence/release-1-quote/journey-browser.json) |
| Journey 1 regression | **PASS** 65 HTTP and 15 SQL checks on isolated local Supabase in run `eb1f91e0`, including pending activation recovery and duplicate callback handling. [HTTP and SQL evidence](evidence/release-1-quote/journey-api-sql.json) |
| Historical UAT, BA and Grafana | **PASS** Existing UAT artifacts and canonical BA files have the same contents as the preceding candidate. The frozen Grafana baseline retains blob `f7760ed5453c10049660158b3d0e8de78db28a91`. |
| Estimated recurring charge | **DEFERRED** The quote contract has no authoritative future recurring estimate. Recurring billing enhancements remain future release scope. |
| Hosted candidate and Vercel | **NOT RUN** Automated tests and sandbox payments used local Supabase. The established hosted UAT, Grafana and AP Support checks remain historical evidence. New live Gemini and preview checks are pending. |

## 5) Core logic

The quote API response adds an additive display field for the net before VAT, taken from the final amount less VAT on the same Billing System quote. The original signed data and persisted quote retain their previous structure. The frontend formats fields returned by the API. The pricing engine, confirmation, activation and payment retry are identical to the previous candidate. [Preview response](../../apps/web/src/app/api/%5B...billing%5D/route.ts) · [Billing engine](../../apps/web/src/lib/server/billing/demo-billing.ts)

The specification gap is in `FR-UPG-04`, which refers to a “new billing period” and “immediate effective timing” without establishing that upgrading resets the cycle. `BR-PRICE-01` specifies pricing ownership and quote validity, and the implemented upgrade applies at successful activation while retaining both stored cycle timestamps. The Product Owner accepted that existing behavior for Release 1. This note records the discrepancy without revising the canonical requirement or creating a new billing rule. [US-02 and FR-UPG-04](../../spec-cards/US-02-preview-upgrade-quote.md) · [BR-PRICE-01](../03-process-and-states/business-rules.md)

## 6) Dependencies

A fresh Basic workspace with an authorized billing actor is required for the controlled preview. Verify the selected workspace and access before testing, because the app's default demo workspace can already be on Pro. The preview also needs its target environment, verified connection settings and a demo Gemini key if the preview includes live AP Support. [Day 3 environment and preview checklist](day-3-pre-release.md)

## 7) Failure modes and remaining release gates

- **HOLD · Release Approval.** Confirm the candidate, preview target and intended audience. The local candidate has tested code and evidence. The cached upstream tip `b1b12f9` still has four commits outside the candidate history even though the canonical BA files match by content. Git reconciliation follows the separate release gate.
- **PENDING · Preview setup.** Verify the project, protected preview access, correct runtime variables and an isolated hosted Basic fixture. After authorization, exercise sign-in, pricing, recovery and reload against that preview and check observability with the displayed request IDs.
- **PENDING · Live AP Support preview check.** Verify the model credential and controlled failure path in the target environment. The accepted historical HTTP 503 remains a known issue. [Existing AP Support evidence](ap-support-observability.md) · [Historical incident](activation-503-investigation.md)

## Mobile navigation follow-up

**PASS** The release candidate uses a left-side drawer at widths up to 680 px. Chrome verified the closed default, vertical navigation, keyboard focus, Escape, backdrop dismissal, client links and Billing access at 320, 390 and 680 px. The desktop sidebar passed at 1366 px. TypeScript, UI 23/23 and the production build passed. All three Journey 1 browser regression flows also passed on isolated local fixtures. [Closed](evidence/mobile-navigation/390-closed.png) · [Open](evidence/mobile-navigation/390-open.png) · [Quote](evidence/mobile-navigation/upgrade-quote-mobile.png) · [Browser checks](evidence/mobile-navigation/browser-checks.json) · [Journey regression](evidence/mobile-navigation/journey-browser.json)
