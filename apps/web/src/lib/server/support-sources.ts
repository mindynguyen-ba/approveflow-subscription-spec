import { workspacePath } from "../workspace-routes";

const plans = workspacePath({ page: "Plans & usage" });

// Evidence maps these customer-facing reference cards to the canonical BA rules.
export const supportSources = {
  "current-plan": {
    label: "Current plan and entitlements",
    href: plans,
    fact: "Use the verified session facts for the current plan, limits and permissions. Unknown values are unverified. Plans & usage lists current entitlements and usage.",
  },
  "billing-roles": {
    label: "Workspace billing permissions",
    href: plans,
    fact: "Only a Workspace Owner or Billing Admin can initiate or confirm a plan change or perform payment recovery. Only active, non-guest members are billable. Guest approvers are not billable.",
  },
  "upgrade-recovery": {
    label: "Upgrade and payment recovery",
    href: plans,
    fact: "An upgrade takes effect only after verified payment and successful activation. If payment fails, keep the current plan and retry payment. If payment is verified and activation fails, keep the current plan and successful payment. Retry activation on the same request without another charge.",
  },
  "upgrade-quote": {
    label: "Upgrade quote and pricing",
    href: plans,
    fact: "The Billing System calculates the final amount. A quote expires after 15 minutes or sooner if pricing inputs change. An eligible billing manager reviews a current quote and explicitly confirms before checkout. This chat cannot verify a quote amount.",
  },
  "approvals": {
    label: "Workspace approvals",
    href: workspacePath({ page: "Approvals" }),
    fact: "The Approvals page lets customers find and review approval items. Action availability depends on role, plan and item state.",
  },
  "support-scope": {
    label: "AP Support guidance limits",
    href: plans,
    fact: "AP Support is read-only guidance for the current workspace. It cannot make changes, verify another workspace or disclose private records. For actual billing amounts or transaction state, direct authorized users to Plans & usage.",
  },
} as const;
