"use client";

import { useEffect, useRef, useState } from "react";
import { CreditCard, Landmark, Smartphone } from "lucide-react";
import {
  billingPost,
  billingRequest,
  BillingResponseError,
} from "../../lib/billing-client";
import {
  sandboxPaymentMethods,
  type SandboxCheckout,
  type SandboxPaymentMethod,
} from "../../lib/billing-types";
import { vnd } from "../../lib/entitlements/catalogue";
import { Action } from "./WorkspaceUI";

const methods = {
  BANK_TRANSFER: ["Bank transfer", "Simulate a transfer confirmation.", Landmark],
  MOMO: ["MoMo", "Simulate a wallet confirmation.", Smartphone],
  CARD: ["Card", "Simulate a card authorization.", CreditCard],
} as const;

const billingDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

export default function SandboxPayment({ attemptId }: { attemptId: string }) {
  const [checkout, setCheckout] = useState<SandboxCheckout | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [method, setMethod] = useState<SandboxPaymentMethod | null>(null);
  const pending = useRef(false);
  const path = `/sandbox/payment-attempts/${attemptId}`;
  const members = checkout?.billable_members;
  const cycleEnd = checkout?.cycle_ends_at ? Date.parse(checkout.cycle_ends_at) : NaN;

  useEffect(() => {
    const controller = new AbortController();
    billingRequest<SandboxCheckout>(path, { signal: controller.signal })
      .then(setCheckout)
      .catch((failure) => {
        if (!controller.signal.aborted)
          setError(
            failure instanceof BillingResponseError
              ? failure.message
              : "Unable to load demo checkout.",
          );
      });
    return () => controller.abort();
  }, [path]);

  async function complete(result: "SUCCESSFUL" | "FAILED") {
    if (pending.current || !method) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await billingRequest<{ change_request_id: string }>(
        path + "/complete",
        billingPost({ result, payment_method: method }),
      );
      window.location.assign(`/plans/status/${response.change_request_id}`);
    } catch (failure) {
      setError(
        failure instanceof BillingResponseError
          ? failure.message
          : "Unable to confirm demo payment.",
      );
      setBusy(false);
      pending.current = false;
    }
  }

  return (
    <main className="workspace-shell sandbox-payment">
      <header className="sandbox-header">
        <CreditCard size={20} /> Demo payment processor{" "}
        <span className="client-badge">Sandbox only</span>
      </header>
      <section className="dashboard-panel workspace-section">
        <h1 className="sandbox-title">Demo checkout</h1>
        <p>Choose a test payment method. No real payment details are needed.</p>
        {checkout ? (
          <>
            <div className="sandbox-total">
              <span>{checkout.pending ? "Total payable today" : "Quoted total"}</span>
              <strong>{vnd(checkout.amount)}</strong>
            </div>
            <dl className="billing-facts">
              <div>
                <dt>Billable members in this quote</dt>
                <dd>{typeof members === "number" ? members : "Unavailable"}</dd>
              </div>
              <div>
                <dt>Existing billing cycle ends</dt>
                <dd>{Number.isFinite(cycleEnd) ? billingDate.format(cycleEnd) : "Unavailable"}</dd>
              </div>
            </dl>
            <p className="muted">Upgrading keeps your existing billing cycle.</p>
            {!checkout.pending && <p role="status" className="sandbox-closed">This attempt is closed. Open the upgrade status to see its result.</p>}
            {checkout.pending && (
              <>
                <fieldset className="sandbox-methods" disabled={busy}>
                  <legend>Payment method</legend>
                  {sandboxPaymentMethods.map((id) => {
                    const [label, description, Icon] = methods[id];
                    return (
                      <label key={id}>
                        <input type="radio" name="payment-method" checked={method === id} onChange={() => setMethod(id)} />
                        <Icon size={19} aria-hidden="true" />
                        <span><strong>{label}</strong><small>{description}</small></span>
                      </label>
                    );
                  })}
                </fieldset>
                {error && <p className="form-error" role="alert">{error}</p>}
                <div className="billing-actions">
                  <Action primary disabled={busy || !method} onClick={() => void complete("SUCCESSFUL")}>
                    {busy ? "Processing…" : "Confirm demo payment"}
                  </Action>
                  <Action disabled={busy || !method} onClick={() => void complete("FAILED")}>
                    Simulate failed payment
                  </Action>
                </div>
              </>
            )}
            <a
              className="dashboard-action"
              href={`/plans/status/${checkout.change_request_id}`}
            >
              Back to upgrade status
            </a>
          </>
        ) : (
          !error && <p role="status">Loading demo checkout…</p>
        )}
        {error && !checkout?.pending && <p className="form-error" role="alert">{error}</p>}
        {!checkout && (
          <a className="dashboard-action" href="/plans">
            Back to plans
          </a>
        )}
      </section>
    </main>
  );
}
