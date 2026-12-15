# Implementation traceability

This is a delivery-status overlay, not a replacement of the baseline [Traceability Map](../02-requirements-map/traceability-map.md). Update only with verified paths, commits and test results.

| Story | Contract / expected behavior | Implementation status | Validation |
| --- | --- | --- | --- |
| US-01 | API-01/07/08, PLN-01, tier rank and quota display | Partial: preview UI + local derived catalogue, no live API | Catalogue unit tests only; UAT-01 NOT RUN |
| US-02 | API-02, UPG-02, 15 min quote, pricing source/eligibility | NOT IMPLEMENTED | UAT-02 NOT RUN |
| US-03 | API-03/05, UPG-03, verified payment and activation, retriable/idempotent | NOT IMPLEMENTED | UAT-02–04; SQL-02–05 NOT RUN |
| US-04 | API-02/03, DNG-02/03, rank/impact/schedule and execute | Partial: read-only cap/transition review only | UAT-05/07; SQL-08 NOT RUN |
| US-05 | API-03 cancel, DNG-03 | NOT IMPLEMENTED | UAT-06 NOT RUN |
| US-06 | API-01/04/05, REC-01–04, 720h/restore | NOT IMPLEMENTED | UAT-08/09; SQL-06/07 NOT RUN |

Current code: [catalogue helpers](../../apps/web/src/lib/entitlements/catalogue.ts), [workspace preview](../../apps/web/src/components/workspace/Workspace.tsx), [unit tests](../../apps/web/tests/catalogue.test.ts). Map every additional FR/AC/BR/state/exception to concrete handler, DB constraint, UI component and executed test during the backend phase. Detailed Jira Gherkin remains authoritative; do not infer missing acceptance wording.
