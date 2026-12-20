import type { BillingQuote } from "../../billing-types";
import type { PlanCode } from "../../entitlements/catalogue";
import {
  BillingError,
  billingConfig,
  checkSignature,
  signature,
} from "./infrastructure";

export type PricingInputs = {
  subscription_id: string;
  current_plan_id: PlanCode;
  target_plan_id: PlanCode;
  billable_members: number;
  current_member_price: number;
  target_member_price: number;
  cycle_starts_at: string;
  cycle_ends_at: string;
  vat_bps: number;
};

type QuoteAmounts = Omit<BillingQuote, "preview_id">;
export type QuoteDraft = {
  owner: string;
  correlation_id: string;
  pricing: PricingInputs;
  amounts: QuoteAmounts;
};

export function demoVatRate() {
  const bps = Number(process.env.APPROVEFLOW_DEMO_VAT_BPS ?? "1000");
  if (!Number.isInteger(bps) || bps < 0 || bps > 10_000) {
    throw new BillingError(
      500,
      "SUB_PRICING_UNAVAILABLE",
      "The billing service could not prepare a quote.",
    );
  }
  return bps;
}

// The demo Billing System owns this calculation. Other parts of the app use
// its signed quote and never calculate a payable amount from catalogue prices.
export function createDemoQuote(
  pricing: PricingInputs,
  now: number,
): QuoteAmounts {
  const start = Date.parse(pricing.cycle_starts_at);
  const end = Date.parse(pricing.cycle_ends_at);
  const fraction = Math.max(0, Math.min(1, (end - now) / (end - start)));
  const credit = Math.round(
    pricing.current_member_price * pricing.billable_members * fraction,
  );
  const charge = Math.round(
    pricing.target_member_price * pricing.billable_members * fraction,
  );
  const vat = Math.round(((charge - credit) * pricing.vat_bps) / 10_000);
  return {
    expires_at: new Date(now + 15 * 60 * 1000).toISOString(),
    billable_members: pricing.billable_members,
    current_member_price: pricing.current_member_price,
    target_member_price: pricing.target_member_price,
    remaining_credit: credit,
    prorated_charge: charge,
    discount_amount: 0,
    vat_amount: vat,
    final_payable_amount: charge - credit + vat,
    cycle_ends_at: pricing.cycle_ends_at,
    currency: "VND",
  };
}

export function sealQuote(quote: QuoteDraft) {
  const payload = Buffer.from(JSON.stringify(quote)).toString("base64url");
  return `${payload}.${signature(billingConfig().quoteSecret, payload)}`;
}

export function unsealQuote(token: string): QuoteDraft {
  const [payload, proof, extra] = token.split(".");
  if (
    !payload ||
    !proof ||
    extra !== undefined ||
    !checkSignature(signature(billingConfig().quoteSecret, payload), proof)
  ) {
    throw new BillingError(
      409,
      "SUB_PREVIEW_EXPIRED",
      "Request a fresh quote before continuing.",
    );
  }
  return JSON.parse(
    Buffer.from(payload, "base64url").toString("utf8"),
  ) as QuoteDraft;
}
