"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  CircleAlert,
  Clock,
  CreditCard,
  LockKeyhole,
  X,
} from "lucide-react";
import {
  billingPost,
  billingRequest,
  BillingResponseError,
} from "../../lib/billing-client";
import type {
  BillingQuotePreview,
  SubscriptionContext,
  UpgradeState,
  UpgradeStatus,
} from "../../lib/billing-types";
import { plans, vnd } from "../../lib/entitlements/catalogue";
import { Action, PageHeader, PanelHeading, StatusPill } from "./WorkspaceUI";

function readableError(error: unknown) {
  return error instanceof BillingResponseError
    ? error.message
    : "The service could not be reached. Please try again.";
}

const dateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export function BillingSignIn() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const pending = useRef(false);
  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    const input = new FormData(event.currentTarget);
    setBusy(true);
    setMessage("");
    try {
      await billingRequest(
        "/billing/session",
        billingPost({
          email: input.get("email"),
          password: input.get("password"),
        }),
      );
      window.location.reload();
    } catch (error) {
      setMessage(readableError(error));
      setBusy(false);
      pending.current = false;
    }
  }

  return (
    <div className="workspace-stack">
      <PageHeader
        title="Plans & usage"
        description="Manage your workspace subscription."
      />
      <section className="dashboard-panel workspace-section billing-sign-in">
        <PanelHeading icon={LockKeyhole}>
          Sign in to workspace billing
        </PanelHeading>
        <p>You’re browsing a portfolio preview. Sign in with your demo workspace account to view its protected subscription and usage.</p>
        <form onSubmit={signIn}>
          <label>
            Email
            <input name="email" type="email" autoComplete="username" required />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          {message && <p role="alert">{message}</p>}
          <button
            type="submit"
            className="dashboard-action filled"
            disabled={busy}
          >
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </section>
    </div>
  );
}

export function BillingSignOut() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function signOut() {
    setBusy(true);
    setError("");
    try {
      await billingRequest("/billing/session/end", billingPost({}));
      window.location.reload();
    } catch (failure) {
      setError(readableError(failure));
      setBusy(false);
    }
  }
  return (
    <div>
      <Action onClick={() => void signOut()} disabled={busy}>
        Sign out of billing
      </Action>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

export function UpgradeQuote({
  context,
  onBack,
}: {
  context: SubscriptionContext;
  onBack: () => void;
}) {
  const [quote, setQuote] = useState<BillingQuotePreview | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [now, setNow] = useState(0);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [stale, setStale] = useState(false);
  const idempotency = useRef("");
  const submitLock = useRef(false);

  useEffect(() => {
    if (!context.can_upgrade) return;
    const controller = new AbortController();
    billingRequest<BillingQuotePreview>(
      `/subscriptions/${context.subscription_id}/change-previews`,
      {
        ...billingPost({ target_plan_id: "TIER_PRO" }),
        signal: controller.signal,
      },
    )
      .then((result) => {
        idempotency.current = crypto.randomUUID();
        setNow(Date.now());
        setQuote(result);
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(readableError(failure));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [context.subscription_id, context.can_upgrade, refresh]);

  useEffect(() => {
    if (!quote) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [quote]);

  function refreshQuote() {
    setQuote(null);
    setLoading(true);
    setError("");
    setStale(false);
    setRefresh((current) => current + 1);
  }

  const seconds = quote
    ? Math.max(0, Math.floor((Date.parse(quote.expires_at) - now) / 1000))
    : 0;
  const expired = Boolean(quote && (!seconds || stale));

  async function confirm() {
    if (!quote || expired || submitLock.current) return;
    submitLock.current = true;
    setConfirming(true);
    setError("");
    try {
      const change = await billingRequest<UpgradeStatus>(
        `/subscriptions/${context.subscription_id}/change-requests`,
        billingPost({
          preview_id: quote.preview_id,
          idempotency_key: idempotency.current,
        }),
      );
      window.location.assign(
        change.payment_session_url ??
          `/plans/status/${change.change_request_id}`,
      );
    } catch (failure) {
      if (
        failure instanceof BillingResponseError &&
        failure.code === "SUB_PREVIEW_EXPIRED"
      )
        setStale(true);
      setError(readableError(failure));
      setConfirming(false);
      submitLock.current = false;
    }
  }

  return (
    <div className="workspace-stack">
      <PageHeader
        title="Upgrade to Pro"
        description="Review pricing before you confirm."
      />
      {!context.can_upgrade ? (
        <section className="dashboard-panel workspace-section billing-unavailable content-empty">
          <CircleAlert size={26} />
          <h2>Upgrade unavailable</h2>
          <p>
            {context.open_change
              ? "A plan change is already in progress."
              : "This workspace is not eligible for this upgrade."}
          </p>
          <Action onClick={onBack}>Back to plans</Action>
        </section>
      ) : loading ? (
        <section
          className="dashboard-panel workspace-section billing-unavailable content-empty"
          aria-busy="true"
          role="status"
        >
          <Clock size={25} /> Calculating your quote…
        </section>
      ) : !quote ? (
        <section className="dashboard-panel workspace-section billing-unavailable content-empty">
          <CircleAlert size={25} />
          <h2>Unable to calculate your quote</h2>
          <p role="alert">{error}</p>
          <div className="billing-actions">
            <Action onClick={onBack}>Back to plans</Action>
            <Action primary onClick={refreshQuote}>
              Retry quote
            </Action>
          </div>
        </section>
      ) : (
        <>
          <div className="billing-review-grid upgrade-quote-grid">
            <section className="dashboard-panel workspace-section upgrade-quote-summary">
              <PanelHeading icon={CreditCard}>Payment summary</PanelHeading>
              <div className="quote-summary-meta muted">
                <p>{quote.billable_members} {quote.billable_members === 1 ? "billable member" : "billable members"} · Current billing period</p>
                <p>
                  {expired ? "Quote expired" : `Quote expires in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`}
                </p>
              </div>
              <dl className="billing-facts">
                <div>
                  <dt>Prorated Pro charge</dt>
                  <dd>{vnd(quote.prorated_charge)}</dd>
                </div>
                <div>
                  <dt>Unused Basic credit</dt>
                  <dd>−{vnd(quote.remaining_credit)}</dd>
                </div>
                {quote.discount_amount > 0 && (
                  <div>
                    <dt>Discount</dt>
                    <dd>−{vnd(quote.discount_amount)}</dd>
                  </div>
                )}
                <div className="quote-subtotal">
                  <dt>Net before VAT</dt>
                  <dd>{vnd(quote.subtotal_before_vat)}</dd>
                </div>
                <div>
                  <dt>Demo VAT</dt>
                  <dd>{vnd(quote.vat_amount)}</dd>
                </div>
                <div className="billing-total">
                  <dt>Total payable today</dt>
                  <dd>{vnd(quote.final_payable_amount)}</dd>
                </div>
              </dl>
              <div className="quote-cycle">
                <dl className="billing-facts">
                  <div>
                    <dt>Existing billing cycle ends</dt>
                    <dd><time dateTime={quote.cycle_ends_at}>{dateFormat.format(new Date(quote.cycle_ends_at))}</time></dd>
                  </div>
                </dl>
                <p>Upgrading keeps your existing billing cycle.</p>
              </div>
              {error && <p role="alert">{error}</p>}
              <div className="billing-actions">
                {expired ? (
                  <Action primary onClick={refreshQuote}>Refresh quote</Action>
                ) : (
                  <Action primary disabled={confirming} onClick={confirm}>
                    {confirming ? "Preparing checkout…" : "Confirm and proceed to payment"}
                  </Action>
                )}
                <Action onClick={onBack}>
                  <ArrowLeft size={14} /> Back to plans
                </Action>
              </div>
            </section>
            <section className="dashboard-panel workspace-section">
              <PanelHeading icon={ArrowUpRight}>Upgrade details</PanelHeading>
              <p className="quote-transition"><strong>Basic</strong><ArrowRight size={14} aria-hidden="true" /><strong>Pro</strong></p>
              <dl className="billing-facts">
                <div>
                  <dt>Basic per billable member</dt>
                  <dd>{vnd(quote.current_member_price)} / month</dd>
                </div>
                <div>
                  <dt>Pro per billable member</dt>
                  <dd>{vnd(quote.target_member_price)} / month</dd>
                </div>
                <div>
                  <dt>Guest approvers</dt>
                  <dd>Non-billable</dd>
                </div>
              </dl>
              <p className="muted">Pro starts after payment is verified and activation completes.</p>
            </section>
          </div>
          <section className="dashboard-panel workspace-section">
            <PanelHeading icon={CheckCircle2}>
              What changes after activation
            </PanelHeading>
            <p>
              Unlimited active projects, up to 100 guest approvers, 500 GB of
              storage and advanced workflow automation.
            </p>
          </section>
        </>
      )}
    </div>
  );
}

const statusCopy: Record<
  UpgradeState,
  [string, string, "amber" | "rose" | "green"]
> = {
  PAYMENT_PENDING: [
    "Payment pending",
    "Complete the sandbox payment to continue.",
    "amber",
  ],
  PAYMENT_FAILED: [
    "Payment failed",
    "Your current plan is still active. You can retry this payment.",
    "rose",
  ],
  ACTIVATION_PENDING: [
    "Activating Pro",
    "Payment is verified. Your current plan stays active while Pro is activated.",
    "amber",
  ],
  ACTIVATION_FAILED: [
    "Activation needs attention",
    "Payment is verified. Retrying activation uses that payment.",
    "rose",
  ],
  APPLIED: [
    "Upgrade complete",
    "Your workspace can use the Pro plan and its entitlements.",
    "green",
  ],
};

export function UpgradeProgress({
  id,
  onBack,
  onHome,
  onApplied,
}: {
  id: string;
  onBack: () => void;
  onHome: () => void;
  onApplied: () => void;
}) {
  const [change, setChange] = useState<UpgradeStatus | null>(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const retryKey = useRef("");
  const actionLock = useRef(false);

  useEffect(() => {
    if (busy) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function load() {
      try {
        const result = await billingRequest<UpgradeStatus>(
          `/change-requests/${id}`,
          { signal: controller.signal },
        );
        if (controller.signal.aborted) return;
        setChange(result);
        if (result.status === "APPLIED") onApplied();
        if (
          result.status === "PAYMENT_PENDING" ||
          result.status === "ACTIVATION_PENDING"
        ) {
          timer = setTimeout(load, 2000);
        }
      } catch (failure) {
        if (!controller.signal.aborted) setError(readableError(failure));
      }
    }
    void load();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [busy, id, onApplied, reload]);

  async function retry(action: "payment-attempts" | "activation-attempts") {
    if (actionLock.current) return;
    actionLock.current = true;
    const key = retryKey.current || (retryKey.current = crypto.randomUUID());
    setBusy(true);
    setError("");
    try {
      const result = await billingRequest<UpgradeStatus>(
        `/change-requests/${id}/${action}`,
        billingPost({ idempotency_key: key }),
      );
      setChange(result);
      retryKey.current = "";
      if (result.payment_session_url)
        window.location.assign(result.payment_session_url);
      else if (result.status === "APPLIED") onApplied();
      else setReload((value) => value + 1);
    } catch (failure) {
      setError(readableError(failure));
    } finally {
      setBusy(false);
      actionLock.current = false;
    }
  }
  const copy = change && statusCopy[change.status];
  const paid =
    change &&
    ["ACTIVATION_PENDING", "ACTIVATION_FAILED", "APPLIED"].includes(
      change.status,
    );
  const current = plans.find((plan) => plan.code === change?.current_plan_id);
  const applied = change?.status === "APPLIED";
  const paymentFailed = change?.status === "PAYMENT_FAILED";
  const activationFailed = change?.status === "ACTIVATION_FAILED";
  const steps = [
    {
      label: paid ? "Payment confirmed" : paymentFailed ? "Payment failed" : "Payment pending",
      done: Boolean(paid),
      failed: paymentFailed,
    },
    {
      label: applied
        ? "Pro activated"
        : activationFailed
          ? "Activation failed"
          : paid
            ? "Activating Pro"
            : "Activate Pro",
      done: applied,
      failed: activationFailed,
    },
    {
      label: applied ? "Upgrade applied" : "Apply upgrade",
      done: applied,
      failed: false,
    },
  ];

  return (
    <div className="workspace-stack">
      <PageHeader
        title="Upgrade status"
        description="Basic → Pro"
      />
      {change && copy ? (
        <div className="billing-review-grid upgrade-status-grid">
          <section className="dashboard-panel workspace-section">
            <PanelHeading icon={Clock}>Upgrade progress</PanelHeading>
            <ol className="upgrade-steps" role="list" aria-label="Upgrade progress">
              {steps.map(({ label, done, failed }) => (
                <li key={label} className="upgrade-step" data-failed={failed || undefined}>
                  <span className="upgrade-step-marker">
                    <input type="checkbox" checked={done} disabled aria-label={label} />
                    {done && <Check size={13} strokeWidth={2.5} aria-hidden="true" />}
                    {failed && <X size={13} strokeWidth={2.5} aria-hidden="true" />}
                  </span>
                  <span className="upgrade-step-label" aria-hidden="true">{label}</span>
                </li>
              ))}
            </ol>
          </section>
          <section
            className="dashboard-panel workspace-section upgrade-status-summary"
            aria-live="polite"
          >
            <PanelHeading icon={CreditCard}>Your upgrade</PanelHeading>
            <div>
              <StatusPill tone={copy[2]}>{copy[0]}</StatusPill>
            </div>
            <div className="upgrade-status-message">
              <h3>{current ? `${current.name} is active` : "Current plan unavailable"}</h3>
              <p>{copy[1]}</p>
            </div>
            <div className="upgrade-status-actions">
              {change.payment_session_url && (
                <a className="dashboard-action filled" href={change.payment_session_url}>
                  Continue to demo payment
                </a>
              )}
              {paymentFailed && (
                <Action primary disabled={busy} onClick={() => void retry("payment-attempts")}>
                  Retry payment
                </Action>
              )}
              {(activationFailed || change.status === "ACTIVATION_PENDING") && (
                <Action primary disabled={busy} onClick={() => void retry("activation-attempts")}>
                  {activationFailed ? "Retry activation" : "Resume activation"}
                </Action>
              )}
              {applied && <Action primary onClick={onHome}>Go to workspace</Action>}
              <Action onClick={onBack}>View plans</Action>
            </div>
          </section>
        </div>
      ) : (
        !error && <p role="status">Loading upgrade status…</p>
      )}
      {error && (
        <section className="dashboard-panel workspace-section" role="alert">
          <p>{error}</p>
          <Action
            onClick={() => {
              setError("");
              setReload((value) => value + 1);
            }}
          >
            Refresh status
          </Action>
        </section>
      )}
    </div>
  );
}
