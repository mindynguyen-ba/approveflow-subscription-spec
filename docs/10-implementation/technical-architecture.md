# Technical architecture

**Proposed target; only frontend preview and pure catalogue helpers are executable in Task 1.**

```text
Desktop browser / Next.js App Router
  ├─ Agency workspace, role-aware product UI
  ├─ Plans & Usage + 3 subscription journeys
  └─ Portfolio System Explorer / read-only Copilot
         ↓ authenticated API handlers
  Domain orchestration / transactional commands
         ├─ Billing adapter (simulated authoritative quote & invoice)
         ├─ Payment adapter (simulated provider with verified callbacks)
         ├─ Usage, entitlement and access services
         └─ Persistent PostgreSQL / Supabase + immutable audit events
```

Use Next.js + TypeScript, reusable CSS tokens and lucide icons for the first runnable foundation; Tailwind/shadcn may be added if helpful after preflight, rather than introducing unused dependencies. Supabase PostgreSQL is intended for durable state; Gemini API is intended for the read-only Copilot. Vercel deploys from `apps/web`. This is a proposed technical delivery, not a new production architecture assertion.

## Design requirements

- Match [API Contracts](../05-data-and-integration/api-contracts.md) and [ERD](../05-data-and-integration/erd-and-data-dictionary.md). Implement API-01–05 canonical routes (under application API prefix); specify delivery schemas for API-06–08 as implementation decisions, not invented canonical contracts.
- Server authorization from authenticated workspace membership; role not trusted from browser. Validate tenant ownership on every query or mutation. RLS, server-side secrets and isolated demo workspaces.
- Transactional uniqueness: one current subscription per workspace; one non-terminal SCR per subscription; provider transaction / idempotency keys; payment attempt exactly one of invoice or change request. Serialize concurrent transitions and revalidate expiry/eligibility.
- Separate payment outcome from activation; retries resume from recorded successful payment without another charge. Callback authentication and replay/idempotency must be tested.
- Downgrade and recovery jobs revalidate eligibility at effective time; use controllable demo clock for deterministic scenarios instead of waiting 30 days. Do not expose unsafe administrative endpoints publicly.
- Audit actual commands and outcomes with workspace, correlation, actor, rule, before/after state, time and redacted context. AI retrieval receives curated docs + authorized event summaries, not secrets or card data. No direct mutation tool.
- Initial migration only creates catalogue tables; full schema, RLS policies and transactional orchestration remain to be implemented and verified. No real Supabase project is provisioned yet.
