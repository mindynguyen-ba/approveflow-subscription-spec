# Portfolio walkthrough

1. Open the Customer App and explain the workspace hierarchy from client to campaign, project and content.
2. Open Plans & Usage as the local fictional owner. Review the Basic → Pro quote, including paid members, proration, VAT, total and expiry.
3. Confirm and open the demo processor. Choose a failed payment first and verify Basic stays active. Retry on the same change request and confirm a successful demo payment.
4. Verify the workspace activates Pro after payment verification. The customer status screen shows progress and the launcher returns when the workspace page loads.
5. Open the recorded HTTP and SQL evidence. Follow the correlation ID through quote, confirmation, verified payment and entitlement activation. The activation-failure scenario includes one successful payment and a separate successful activation retry. [Basic → Pro verification](basic-to-pro-verification.md)

Payment uses the local sandbox. Supabase persists the subscription and audit results. The other two subscription journeys remain separate runtime milestones.
