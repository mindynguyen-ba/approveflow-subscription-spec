# Product architecture — Agency Content Workspace

**Status:** Design direction agreed; foundation preview, not full content-operations requirements.

ApproveFlow serves Vietnamese content agencies juggling several clients, campaigns, projects, channels and content formats. The design uses Notion as an information-architecture benchmark, not as a design to copy: a persistent workspace shell, restrained visual system, multiple views of relational content and contextual detail panels.

## Proposed workspace model

- Workspace: organization-level subscription, roles and permissions.
- Client Hub: fictional sample client profile, brand context, marketing strategy, content plan, campaigns, projects and content.
- Campaign: proposed strategic initiative, period and objectives.
- Project: proposed delivery unit under a campaign (the billable active-project quota is a workspace-wide cap).
- Content item: belongs to a project; format, channel, brief, owner, due date and review state.
- Strategy goals and content pillars contextualize campaigns and deliverables.

Client/campaign/project/content relationships are an **extension proposal**, not changes to the existing subscription ERD. Validate cardinality and lifecycle as separate requirements before production CRUD. Do not invent plan quotas for clients or campaigns.

## Sitemap

- Agency overview; All content; Approvals; Calendar
- Clients → Overview, Strategy & Plan, Campaigns, Projects, Content
- Settings → Plans & Usage (subscription-level, not client-level)
- AP Support opens from the shared workspace shell. Technical evidence comes from API results, runtime logs and Supabase.

Strategy and Plan views must preserve objective → audience → key message → content pillar → campaign → project → content context. Reports, Brand Hub, advanced editors and approval execution are later content-operations requirements; the foundation previews sample data without claiming full functionality.

The three baselined subscription journeys remain [US-01–US-06](../../spec-cards/README.md).
