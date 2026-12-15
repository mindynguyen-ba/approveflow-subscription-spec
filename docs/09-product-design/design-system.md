# Design system and reference

The two approved mockups define the desktop UI design baseline. The client dashboard preview implements both layouts with fictional data.

| Token | Direction |
| --- | --- |
| Canvas / panel | #FFFFFF / #F6F4F1 |
| Ink / muted | #242323 / #797975 |
| Separator | #E9E7E3 |
| Brand accent | #655588 (muted plum, distinct from Notion) |
| Semantic colors | green for approved, amber for review, clay for changes requested |
| Typography | System sans-serif with Inter fallback |
| Layout | Desktop-first. Client Overview uses a 235px sidebar and 320px campaign panel. Strategy & Plan uses a 250px sidebar and 268px resources panel. On narrower displays the right panels stack below the main content. |

Prefer useful hierarchy and real labels, not KPI decoration. Use a consistent shell, content data table, board, calendar/schedule view, client hub, detail panel, confirmation dialog, plan comparison and entitlement warning. Focus-visible styles, labels and semantic button/table elements are required. Do not rely on color alone for states. Never squeeze billing and quota disclosures into ambiguous badges.

## Official UI design baseline

- **Client Overview** uses the workspace sidebar, client banner and tabs, overview cards, project table and contextual campaign panel. [ApproveFlow Client Strategy Dashboard-1.png](../assets/redesign/client-strategy-dashboard.png)
- **Strategy & Plan** uses the same client shell with strategy summary cards, a campaign timeline and table, and a supporting sidebar. [ApproveFlow Strategy Dashboard-2.png](../assets/redesign/strategy-dashboard.png)

Use the [Plan Catalogue](../01-business-context/plan-catalogue.md) for prices and entitlements. In the demo, surface the subscription in workspace navigation and Plans & Usage. Display prices in VND per active paid member per month, excluding VAT. Client, campaign, project, people and date examples are illustrative.

The production assets are local WebP images generated with ImageGen from three briefs. The [skincare banner](../../apps/web/public/client-dashboard/skincare.webp) uses cream packaging, brushed gold caps, white flowers and negative space for the client name. The [holiday cover](../../apps/web/public/client-dashboard/holiday.webp) uses warm gift boxes, satin ribbons and evergreen foliage. The [avatar strip](../../apps/web/public/client-dashboard/people.webp) shows three fictional agency portraits.

The [workspace montage](../assets/redesign/workspace-montage.png) records earlier design exploration. The original BA wireframes and lifecycle states are in [UI State Specifications](../04-specifications/ui-state-specs.md). See the [client dashboard review](../11-live-demo/test-evidence.md#client-dashboard-review).
