# Design system and reference

The two approved mockups define the desktop UI design baseline. The current app is an interactive wireframe.

| Token | Direction |
| --- | --- |
| Canvas / panel | #FFFFFF / #F6F4F1 |
| Ink / muted | #242323 / #797975 |
| Separator | #E9E7E3 |
| Brand accent | #655588 (muted plum, distinct from Notion) |
| Semantic colors | green for approved, amber for review, clay for changes requested |
| Typography | System sans-serif with Inter fallback |
| Layout | desktop-first, ~245px sidebar, 34px canvas inset, 4px spacing increments, 7–12px radius |

Prefer useful hierarchy and real labels, not KPI decoration. Use a consistent shell, content data table, board, calendar/schedule view, client hub, detail panel, confirmation dialog, plan comparison and entitlement warning. Focus-visible styles, labels and semantic button/table elements are required. Do not rely on color alone for states. Never squeeze billing and quota disclosures into ambiguous badges.

## Official UI design baseline

- **Client Overview** uses the workspace sidebar, client banner and tabs, overview cards, project table and contextual campaign panel. [ApproveFlow Client Strategy Dashboard-1.png](../assets/redesign/client-strategy-dashboard.png)
- **Strategy & Plan** uses the same client shell with strategy summary cards, a campaign timeline and table, and a supporting sidebar. [ApproveFlow Strategy Dashboard-2.png](../assets/redesign/strategy-dashboard.png)

Use the [Plan Catalogue](../01-business-context/plan-catalogue.md) for prices and entitlements. In the demo, surface the subscription in workspace navigation and Plans & Usage. Display prices in VND per active paid member per month, excluding VAT. Client, campaign, project, people and date examples are illustrative.

The [workspace montage](../assets/redesign/workspace-montage.png) records earlier design exploration. The original BA wireframes and lifecycle states are in [UI State Specifications](../04-specifications/ui-state-specs.md). See [browser review evidence](../11-live-demo/test-evidence.md#desktop-wireframe-review) for current design gaps.
