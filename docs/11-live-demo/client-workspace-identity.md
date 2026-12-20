# Client Workspace identity · PO review

> **Historical.** Client identity review from before Release 1 approval. [Release 1 portfolio status](../../README.md#release-1--live-portfolio)

## 1) Goal

Restore Lumi Cosmetics, Maison Living and The Daily’s visual identity and campaign context within the approved neutral ApproveFlow shell.

## 2) Role in pipeline

Local UI/UX candidate → client-specific PO feedback → browser and Journey 1 regression → PO review. Release remains **HOLD**.

## 3) Input

Port 3340 supplied the original client visuals. The port 3350 baseline supplied the approved navigation, typography, actions and page structure. Both an original reference and the immediately preceding UI were captured. The implementation reuses repository assets and the existing client, campaign and content records.

## 4) Output

Client Overview uses the original cover and logo treatment in a shared 120–152 CSS px desktop banner. Campaigns, Projects, Content and Strategy & Plan retain compact identity headers. The strategy card shows the recorded client goal. Photos appear in the cover and, when campaign-specific artwork exists, in the campaign summary.

| Client | Desktop | Mobile |
| --- | --- | --- |
| Lumi Cosmetics | [3340](evidence/client-workspace-identity/reference-1366-lumi.png) · [Before](evidence/client-workspace-identity/before-1366-lumi.png) · [After](evidence/client-workspace-identity/after-1366-lumi.png) | [3340](evidence/client-workspace-identity/reference-390-lumi.png) · [Before](evidence/client-workspace-identity/before-390-lumi.png) · [After](evidence/client-workspace-identity/after-390-lumi.png) |
| Maison Living | [3340](evidence/client-workspace-identity/reference-1366-maison.png) · [Before](evidence/client-workspace-identity/before-1366-maison.png) · [After](evidence/client-workspace-identity/after-1366-maison.png) | [3340](evidence/client-workspace-identity/reference-390-maison.png) · [Before](evidence/client-workspace-identity/before-390-maison.png) · [After](evidence/client-workspace-identity/after-390-maison.png) |
| The Daily | [3340](evidence/client-workspace-identity/reference-1366-daily.png) · [Before](evidence/client-workspace-identity/before-1366-daily.png) · [After](evidence/client-workspace-identity/after-1366-daily.png) | [3340](evidence/client-workspace-identity/reference-390-daily.png) · [Before](evidence/client-workspace-identity/before-390-daily.png) · [After](evidence/client-workspace-identity/after-390-daily.png) |

- **PASS** 12 Chrome checks across all three clients at 1920 × 1080, 1366 × 768, 1024 × 768 and 390 × 844. Verified cover assets and header height, no page overflow, all four compact tabs, client-scoped filters, the campaign link and browser Back. Opening Overview had no campaign selected. [Chrome results](evidence/client-workspace-identity/client-chrome.json)
- **PASS** Repository validation, Python 23/23, web 24/24, UI 22/22 and production build.
- **PASS** Journey 1 local Supabase run `ccd3b359` with 65 HTTP and 15 SQL checks, including duplicate callbacks, payment and activation retry, interrupted activation recovery and tenant isolation. The sanitized evidence retains only the check names, statuses and request IDs. [Journey 1 results](evidence/client-workspace-identity/journey-api-sql.json)

## 5) Core logic

The summary displays the first campaign in each client's current campaign order. Lumi's Holiday Campaign has recorded dates, status, artwork and an existing campaign strategy note. Maison's Product Launch and The Daily's Brand Awareness use their own linked creative briefs. Their individual dates and status are unavailable. The planning period and client goals remain separately labeled. Only an explicit link click opens campaign details.

## 6) Dependencies

The shared client header uses the bundled beauty, interiors and editorial images. The campaign link uses the existing client route. Browser verification used local Chrome and Journey 1 used isolated local Supabase fixtures.

## 7) Failure modes

If a client has no campaign, Overview shows a short empty state. The existing timeline and filter demonstrations for Maison and The Daily retain their synthetic example values and identify them as sample planning data. The campaign summaries and detail panels show only recorded campaign metadata. Physical-device QA was **NOT RUN**.
