import type { PlanCode } from "./entitlements/catalogue";

export type UpgradeState =
  | "PAYMENT_PENDING"
  | "PAYMENT_FAILED"
  | "ACTIVATION_PENDING"
  | "ACTIVATION_FAILED"
  | "APPLIED";

export type UpgradeStatus = {
  change_request_id: string;
  source_plan_id: PlanCode;
  target_plan_id: PlanCode;
  current_plan_id: PlanCode;
  status: UpgradeState;
  payment_session_url: string | null;
};

export type SubscriptionContext = {
  subscription_id: string;
  workspace_name: string;
  current_plan_id: PlanCode;
  status: "ACTIVE" | "PAST_DUE" | "RESTRICTED";
  cycle_ends_at: string;
  billable_members: number;
  can_manage_billing: boolean;
  can_upgrade: boolean;
  usage: { projects: number; guests: number; storageGB: number } | null;
  entitlements: Record<string, unknown>;
  open_change: UpgradeStatus | null;
};

export type BillingQuote = {
  preview_id: string;
  expires_at: string;
  billable_members: number;
  current_member_price: number;
  target_member_price: number;
  remaining_credit: number;
  prorated_charge: number;
  discount_amount: number;
  vat_amount: number;
  final_payable_amount: number;
  currency: "VND";
  cycle_ends_at: string;
};

export type BillingQuotePreview = BillingQuote & {
  subtotal_before_vat: number;
};

export type SandboxCheckout = {
  amount: number;
  currency: "VND";
  change_request_id: string;
  pending: boolean;
  billable_members?: number;
  cycle_ends_at?: string;
};

export const sandboxPaymentMethods = ["BANK_TRANSFER", "MOMO", "CARD"] as const;
export type SandboxPaymentMethod = (typeof sandboxPaymentMethods)[number];
