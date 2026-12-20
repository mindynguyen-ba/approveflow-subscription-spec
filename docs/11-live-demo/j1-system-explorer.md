# System Explorer · Journey 1

> **Superseded · PO decision, 17 December 2026 ICT.** This runbook and the Explorer test results document the verified historical implementation. [Grafana OSS impact assessment and review gate](../10-implementation/j1-observability-impact-assessment.md)

## 1) Goal

Inspect persisted Journey 1 events for the five Human UAT workspaces. The operator can select a run or look it up by correlation ID and read its state transitions in Vietnam time.

## 2) Role in pipeline

The Customer App writes events through the existing billing runtime. The separate Explorer on port 3001 reads the hosted timeline after each transaction commits. System Flow shows the expected BA steps, and Requirements links to the source and accepted Human UAT evidence.

## 3) Input

The operator supplies the Supabase demo Postgres password and a separate Explorer passphrase at startup. The Explorer uses the existing hosted profile to verify the project and TLS endpoint. The workspace selector uses the five approved Human UAT slugs. Runtime Events accepts an optional correlation UUID and an event type.

## 4) Output

Runtime Events shows the persisted event, time in ICT, previous and new states, correlation ID and change request ID. It refreshes every five seconds while visible. Select a workspace or set a correlation ID to pin the view while recording. Requests within an event sequence appear oldest to newest.

## 5) Core logic

The server validates the Explorer session and workspace before querying PostgreSQL. It reads a bounded list of recent runs and the selected run's events in one read-only transaction, ordering events by their persisted ID. Quote-only runs appear with their actual events, and blank states use a dash.

## 6) Dependencies

Use Node.js with the Customer App's existing `pg` dependency and the owner-only hosted profile and CA certificate. From the repository root, run:

```sh
zsh apps/explorer/start.zsh
```

Enter both values at the hidden Terminal prompts. Keep Terminal open and sign in at [System Explorer](http://127.0.0.1:3001/explorer) using the Explorer passphrase. The Customer App shortcut defaults to port 3337. Set `APPROVEFLOW_EXPLORER_CUSTOMER_ORIGIN` to another loopback Customer App origin when needed.

The local operator process uses the database operator login because the existing billing runtime role can append events but cannot select them. The launcher passes the password through stdin and the server uses it in memory for this local session. The browser receives only its separate Explorer session. The operator database credential is privileged, and this local setup is limited to the project owner. A shared Explorer would need its own restricted database reader and operator identity policy.

## 7) Failure modes

- Startup requires a free port 3001, the verified demo profile and a valid database password. The launcher stops if it cannot verify the connection or read the event table.
- An expired or signed-out Explorer session returns to its sign-in page. A connection error clears the data display and gives an explicit unavailable message.
- A workspace outside the allowlist or a malformed correlation ID is rejected. A valid UUID without events in the selected workspace shows an empty state.
- An event that commits after a read appears on the next refresh. Expected flow steps and database events are displayed separately.
