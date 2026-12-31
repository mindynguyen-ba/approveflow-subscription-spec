# Demo scenarios

Use separate resettable workspaces and actual execution records for each scenario. Payment always simulated; no financial transaction.

| Journey | Demonstrate | Required observations |
| --- | --- | --- |
| J1 | Basic → Pro, then payment failure and paid/activation failure | Current plan unchanged before successful activation, exactly one SCR, no duplicate charges, retries safe |
| J2 | Pro → Starter with 18 active projects; cancel; reschedule and run at cycle end | Scheduling permitted despite 18/10; retained data; new resource blocked above limit; cancellation/revalidation correct |
| J3 | Failed recurring invoice, 720h grace, expiry, retry and restore | Plan change blocked while overdue; normal access pre-expiry; read-only after expiry; all required invoices paid before restoration |

Use [canonical UAT scenarios](../06-validation-and-uat/uat-specification.md). A scenario is not PASS until it has been executed with recorded outcomes. Do not fill a runtime log with sample events that look executed.
