# Demo data and isolation

Only invented sample organizations and content. Studio Agency includes Lumi Cosmetics, Maison Living and The Daily; these are illustrative names, campaigns and briefs, not customers or business results.

The initial read-only UI starts on Basic with sample usage of 18 projects, 8 guests, 21 GB, 480 automation runs, 6 workflows and 2 integrations. Six sample content rows are illustrative, not an exhaustive resource inventory. No claim of persisted live project usage. Prices/entitlements match the Plan Catalogue: Starter 39,000; Basic 79,000; Pro 149,000 VND per active member/month excluding VAT.

For backend scenario fixtures, seed isolated workspaces with an authorized owner, billing admin and agency member. Mock Billing adapter owns sample billable membership and invoice line items. Prepare deterministic cases: upgrade success; failed payment; paid/activation failed; duplicate callback; expired quote; scheduled over-quota downgrade; cancellation; revalidation failure; recurring overdue within grace; expired grace; multiple required invoices; restoration failure. Use a controlled test clock and record each transition, not arbitrary frontend status toggles.

Never request actual payment/card details. Use generated identifiers and test-only references. One demo visitor must not modify another visitor's data; session-scoped workspace and secure reset are required for public deployment.
