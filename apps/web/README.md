# ApproveFlow web — Phase 1 foundation

This desktop-first agency workspace follows the agreed redesign. It has read-only fictional Client Hubs, Strategy & Plan, campaign/project context, content list/board/schedule, search/filter, detail panels, workspace-level plan comparison and a specification reference Explorer. It is not a complete subscription engine.

Run `npm ci && npm run dev` inside this directory; use Node >=22.13. Run `npm test`, `npm run test:ui`, `npm run typecheck` and `npm run build` to check the foundation. No external accounts are required for this preview.

- Price catalogue and rank classification come from the BA baseline.
- Usage and client data are fictional. No persisted resource writes, SCR, quote, payments, AI responses, auth or database are connected.
- Do not enter real payment data or credentials into the preview.
- The next phase implements all six user stories across three journeys, preserving the canonical contracts and verifying actual execution.

See [implementation scope](../../docs/10-implementation/implementation-scope.md) and [deployment guide](../../docs/11-live-demo/deployment-guide.md).
