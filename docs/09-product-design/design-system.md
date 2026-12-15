# Design system and reference

The two approved mockups define the desktop UI design baseline. The demo uses their shared shell, warm palette and compact controls across Agency Overview, All Content, Approvals, Calendar, Client Hub, Plans & Usage and System Explorer.

| Token | Direction |
| --- | --- |
| Canvas / panel / secondary surface | #FDFCFB / #FFFDFC / #F8F5F2 |
| Ink / muted | #171719 / #656269 |
| Separator | #EAE6E2 |
| Primary action / focus | #252222 / #655588 |
| Semantic colors | green for approved, amber for review, clay for changes requested |
| Typography | System sans-serif with Inter fallback |
| Layout | Desktop-first. The workspace uses a 235px sidebar and client campaign details use a 320px panel. Strategy & Plan uses a 250px sidebar and 268px resources panel. At smaller widths, rails stack, and wide tables and boards scroll in their own regions. |

Prefer useful hierarchy and real labels, not KPI decoration. Use a consistent shell, content data table, board, calendar/schedule view, client hub, detail panel, confirmation dialog, plan comparison and entitlement warning. Focus-visible styles, labels and semantic button/table elements are required. Do not rely on color alone for states. Never squeeze billing and quota disclosures into ambiguous badges.

## Official UI design baseline

- **Client Overview** uses the workspace sidebar, client banner and tabs, overview cards, project table and contextual campaign panel. [ApproveFlow Client Strategy Dashboard-1.png](../assets/redesign/client-strategy-dashboard.png)
- **Strategy & Plan** uses the same client shell with strategy summary cards, a campaign timeline and table, and a supporting sidebar. [ApproveFlow Strategy Dashboard-2.png](../assets/redesign/strategy-dashboard.png)

Use the [Plan Catalogue](../01-business-context/plan-catalogue.md) for prices and entitlements. In the demo, surface the subscription in workspace navigation and Plans & Usage. Display prices in VND per active paid member per month, excluding VAT. Client, campaign, project, people and date examples are illustrative.

The demo uses local WebP images generated with ImageGen. The [Lumi banner](../../apps/web/public/client-dashboard/skincare.webp) uses cream packaging, brushed gold caps, white flowers and negative space for the client name. The [holiday cover](../../apps/web/public/client-dashboard/holiday.webp) uses gift boxes, satin ribbons and evergreen foliage. The [Maison banner](../../apps/web/public/client-dashboard/maison.webp) uses ivory stoneware, oak, linen and a sunlit arch. The [Daily banner](../../apps/web/public/client-dashboard/daily.webp) uses an unlettered journal, coffee and glasses on warm stone. The [avatar strip](../../apps/web/public/client-dashboard/people.webp) shows three fictional agency portraits.

The [workspace montage](../assets/redesign/workspace-montage.png) records earlier design exploration. The original BA wireframes and lifecycle states are in [UI State Specifications](../04-specifications/ui-state-specs.md). See the [client dashboard review](../11-live-demo/test-evidence.md#client-dashboard-review).
