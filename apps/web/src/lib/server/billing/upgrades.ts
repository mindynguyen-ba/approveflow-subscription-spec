import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import type { PoolClient } from "pg";
import type {
  SandboxCheckout,
  SubscriptionContext,
  UpgradeState,
  UpgradeStatus,
} from "../../billing-types";
import type { PlanCode } from "../../entitlements/catalogue";
import {
  createDemoQuote,
  demoVatRate,
  sealQuote,
  unsealQuote,
  type PricingInputs,
} from "./demo-billing";
import { BillingError, billingTransaction, dedicatedBillingWorkspace, digest } from "./infrastructure";

type Subscription = {
  subscription_id: string;
  workspace_id: string;
  workspace_name: string;
  slug: string;
  current_plan_id: PlanCode;
  status: SubscriptionContext["status"];
  billing_cycle_start_at: Date;
  billing_cycle_end_at: Date;
  billable_members: number;
  has_overdue_invoice: boolean;
  can_manage_billing: boolean;
};

type Change = {
  change_request_id: string;
  subscription_id: string;
  source_plan_id: PlanCode;
  target_plan_id: PlanCode;
  status: UpgradeState;
  correlation_id: string;
  quote_digest: string;
  quote: {
    final_payable_amount: number;
    billable_members?: number;
    cycle_ends_at?: string;
  };
};

type Attempt = {
  payment_attempt_id: string;
  change_request_id: string;
  subscription_id: string;
  invoice_id: string | null;
  amount: string;
  currency: "VND";
  status: "PENDING" | "SUCCESSFUL" | "FAILED";
  provider_transaction_id: string | null;
};

function checkoutStatus(change: Change, attemptId: string): UpgradeStatus {
  return {
    change_request_id: change.change_request_id,
    source_plan_id: change.source_plan_id,
    target_plan_id: change.target_plan_id,
    current_plan_id: change.source_plan_id,
    status: "PAYMENT_PENDING",
    payment_session_url: `/sandbox/checkout/${attemptId}`,
  };
}

export type PaymentResult = {
  event_id: string;
  provider_transaction_id: string;
  payment_attempt_id: string;
  invoice_id: string | null;
  result: "SUCCESSFUL" | "FAILED";
  amount: number;
  currency: string;
  occurred_at: string;
};

type CallbackOutcome = "PAYMENT_FAILED" | "ACTIVATION_FAILED" | "APPLIED";

const missing = () =>
  new BillingError(
    404,
    "SUB_CHANGE_NOT_FOUND",
    "The plan change could not be found.",
  );
const forbidden = () =>
  new BillingError(
    403,
    "SUB_ACCESS_FORBIDDEN",
    "Your account cannot manage billing for this workspace.",
  );
const conflict = () =>
  new BillingError(
    409,
    "SUB_CHANGE_REQUEST_CONFLICT",
    "A plan change is already in progress.",
  );
const invalidState = () =>
  new BillingError(
    409,
    "SUB_CHANGE_STATE_INVALID",
    "Refresh the upgrade status before continuing.",
  );
const expired = () =>
  new BillingError(
    409,
    "SUB_PREVIEW_EXPIRED",
    "Your quote expired or its details changed. Request a new quote.",
  );
const idempotencyConflict = () =>
  new BillingError(
    409,
    "SUB_IDEMPOTENCY_CONFLICT",
    "This confirmation was already used for another request.",
  );
const mismatch = () =>
  new BillingError(
    422,
    "PAYMENT_RESULT_MISMATCH",
    "The payment result does not match the expected transaction.",
  );

async function scope(
  db: PoolClient,
  target: { workspace: string } | { subscription: string },
  user: string | null,
  write: boolean,
  allowMemberContext = false,
) {
  const lookup =
    "workspace" in target
      ? "(w.slug = $1 or w.workspace_id::text = $1)"
      : "s.subscription_id = $1";
  const result = await db.query<Subscription>(
    `
    select s.*, w.slug, w.workspace_name,
      coalesce(actor.role in ('OWNER','BILLING_ADMIN'), false) can_manage_billing,
      (select count(*)::integer from public.workspace_membership m
         where m.workspace_id = w.workspace_id and m.active and m.role <> 'GUEST') billable_members,
      exists(select 1 from public.invoice i where i.subscription_id = s.subscription_id and i.status = 'PAST_DUE') has_overdue_invoice
    from public.subscription s join public.workspace w on w.workspace_id = s.workspace_id
    left join public.workspace_membership actor
      on actor.workspace_id = w.workspace_id and actor.user_id = $2 and actor.active
    where ${lookup}
    and ($4::text is null or w.slug = $4)
    and ($2::uuid is null or actor.role in ('OWNER','BILLING_ADMIN')
         or ($3::boolean and actor.role = 'MEMBER'))
    ${write ? "for update of s" : "for share of s"}
  `,
    [
      "workspace" in target ? target.workspace : target.subscription,
      user,
      allowMemberContext,
      dedicatedBillingWorkspace(),
    ],
  );
  const subscription = result.rows[0];
  if (!subscription) {
    if (user) throw forbidden();
    throw missing();
  }
  return subscription;
}

async function openChange(db: PoolClient, subscriptionId: string) {
  const { rows } = await db.query<Change>(
    `
    select * from public.subscription_change_request
    where subscription_id = $1 and status <> 'APPLIED'
  `,
    [subscriptionId],
  );
  return rows[0];
}

async function changeById(db: PoolClient, id: string) {
  const { rows } = await db.query<Change>(
    "select * from public.subscription_change_request where change_request_id = $1",
    [id],
  );
  if (!rows[0]) throw missing();
  return rows[0];
}

async function attemptById(db: PoolClient, id: string) {
  const { rows } = await db.query<Attempt>(
    `
    select a.*, r.subscription_id from public.payment_attempt a
    join public.subscription_change_request r using (change_request_id)
    where a.payment_attempt_id = $1
  `,
    [id],
  );
  if (!rows[0])
    throw new BillingError(
      404,
      "PAYMENT_ATTEMPT_NOT_FOUND",
      "The payment attempt could not be found.",
    );
  return rows[0];
}

async function asStatus(
  db: PoolClient,
  sub: Subscription,
  change: Change,
): Promise<UpgradeStatus> {
  const pending =
    change.status === "PAYMENT_PENDING"
      ? (
          await db.query<{ payment_attempt_id: string }>(
            `
      select payment_attempt_id from public.payment_attempt
      where change_request_id = $1 and status = 'PENDING'
    `,
            [change.change_request_id],
          )
        ).rows[0]
      : undefined;
  return {
    change_request_id: change.change_request_id,
    source_plan_id: change.source_plan_id,
    target_plan_id: change.target_plan_id,
    current_plan_id: sub.current_plan_id,
    status: change.status,
    payment_session_url: pending
      ? `/sandbox/checkout/${pending.payment_attempt_id}`
      : null,
  };
}

async function event(
  db: PoolClient,
  sub: Subscription,
  entry: {
    correlation: string;
    user?: string;
    request?: string;
    type: string;
    before?: string;
    after?: string;
    details?: Record<string, string | number>;
  },
) {
  await db.query(
    `
    insert into public.subscription_event
      (workspace_id, subscription_id, correlation_id, actor_id, change_request_id, event_type, previous_state, new_state, details)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
  `,
    [
      sub.workspace_id,
      sub.subscription_id,
      entry.correlation,
      entry.user ?? null,
      entry.request ?? null,
      entry.type,
      entry.before ?? null,
      entry.after ?? null,
      entry.details ?? {},
    ],
  );
}

export async function subscriptionContext(
  user: string,
  workspace: string,
): Promise<SubscriptionContext> {
  return billingTransaction(async (db) => {
    const sub = await scope(db, { workspace }, user, false, true);
    const open = sub.can_manage_billing
      ? await openChange(db, sub.subscription_id)
      : null;
    const latest = await db.query<NonNullable<SubscriptionContext["usage"]>>(
      `
      select active_projects projects, guest_approvers guests, storage_gb "storageGB"
      from public.usage_snapshot where workspace_id = $1 order by captured_at desc, snapshot_id desc limit 1
    `,
      [sub.workspace_id],
    );
    const entitlements = await db.query<{
      entitlement_code: string;
      entitlement_value: unknown;
    }>(
      `
      select entitlement_code, entitlement_value from public.plan_entitlement where plan_id = $1
    `,
      [sub.current_plan_id],
    );
    return {
      subscription_id: sub.subscription_id,
      workspace_name: sub.workspace_name,
      current_plan_id: sub.current_plan_id,
      status: sub.status,
      cycle_ends_at: sub.billing_cycle_end_at.toISOString(),
      billable_members: sub.billable_members,
      can_manage_billing: sub.can_manage_billing,
      can_upgrade:
        sub.can_manage_billing &&
        sub.status === "ACTIVE" &&
        !sub.has_overdue_invoice &&
        sub.billable_members > 0 &&
        sub.billing_cycle_end_at.getTime() > Date.now() &&
        sub.current_plan_id === "TIER_BASIC" &&
        !open,
      usage: latest.rows[0] ?? null,
      entitlements: Object.fromEntries(
        entitlements.rows.map((row) => [
          row.entitlement_code,
          row.entitlement_value,
        ]),
      ),
      open_change: open ? await asStatus(db, sub, open) : null,
    };
  });
}

function checkEligibility(sub: Subscription) {
  if (
    sub.status !== "ACTIVE" ||
    sub.has_overdue_invoice ||
    sub.billable_members < 1 ||
    sub.billing_cycle_end_at.getTime() <= Date.now()
  ) {
    throw new BillingError(
      409,
      "SUB_CHANGE_NOT_ELIGIBLE",
      "This workspace is not eligible to change plans at the moment.",
    );
  }
}

async function pricingInputs(
  db: PoolClient,
  sub: Subscription,
  target: unknown,
): Promise<PricingInputs> {
  const invalidTarget = () =>
    new BillingError(
      400,
      "SUB_TARGET_PLAN_INVALID",
      "This preview supports upgrades from Basic to Pro.",
    );
  if (sub.current_plan_id !== "TIER_BASIC" || target !== "TIER_PRO")
    throw invalidTarget();
  const { rows } = await db.query<{
    plan_id: PlanCode;
    rank: number;
    price_per_active_member: string;
  }>(
    `
    select plan_id, rank, price_per_active_member from public.plan
      where plan_id in ($1,$2) and currency = 'VND' and status = 'ACTIVE'
  `,
    [sub.current_plan_id, target],
  );
  const current = rows.find(({ plan_id }) => plan_id === sub.current_plan_id);
  const next = rows.find(({ plan_id }) => plan_id === target);
  if (!current || !next || next.rank <= current.rank) throw invalidTarget();
  return {
    subscription_id: sub.subscription_id,
    current_plan_id: sub.current_plan_id,
    target_plan_id: target,
    billable_members: sub.billable_members,
    current_member_price: Number(current.price_per_active_member),
    target_member_price: Number(next.price_per_active_member),
    cycle_starts_at: sub.billing_cycle_start_at.toISOString(),
    cycle_ends_at: sub.billing_cycle_end_at.toISOString(),
    vat_bps: demoVatRate(),
  };
}

export function previewUpgrade(
  user: string,
  subscription: string,
  target: unknown,
) {
  return billingTransaction(async (db) => {
    const sub = await scope(db, { subscription }, user, false);
    checkEligibility(sub);
    if (await openChange(db, subscription)) throw conflict();
    const pricing = await pricingInputs(db, sub, target);
    const correlation = randomUUID();
    const amounts = createDemoQuote(pricing, Date.now());
    const token = sealQuote({
      owner: user,
      correlation_id: correlation,
      pricing,
      amounts,
    });
    await event(db, sub, {
      correlation,
      user,
      type: "UPGRADE_QUOTE_CREATED",
      details: { target: pricing.target_plan_id },
    });
    return { data: { ...amounts, preview_id: token }, correlation };
  });
}

export function confirmUpgrade(
  user: string,
  subscription: string,
  token: string,
  key: string,
) {
  return billingTransaction(async (db) => {
    const sub = await scope(db, { subscription }, user, true);
    const quote = unsealQuote(token);
    if (quote.owner !== user || quote.pricing.subscription_id !== subscription)
      throw forbidden();
    const quoteDigest = digest(token);
    const existing = (
      await db.query<Change>(
        `
      select * from public.subscription_change_request where subscription_id = $1 and idempotency_key = $2
    `,
        [subscription, key],
      )
    ).rows[0];
    if (existing) {
      if (existing.quote_digest !== quoteDigest) throw idempotencyConflict();
      const { rows } = await db.query<{
        payment_attempt_id: string;
      }>(
        `select payment_attempt_id from public.payment_attempt
         where change_request_id = $1 order by created_at, payment_attempt_id limit 1`,
        [existing.change_request_id],
      );
      const [initialAttempt] = rows;
      return {
        data: checkoutStatus(existing, initialAttempt.payment_attempt_id),
        correlation: existing.correlation_id,
        created: false,
      };
    }

    if (await openChange(db, subscription)) throw conflict();
    if (
      Date.parse(quote.amounts.expires_at) <= Date.now() ||
      quote.pricing.current_plan_id !== sub.current_plan_id
    )
      throw expired();
    checkEligibility(sub);
    const current = await pricingInputs(db, sub, quote.pricing.target_plan_id);
    if (JSON.stringify(current) !== JSON.stringify(quote.pricing))
      throw expired();

    const change = (
      await db.query<Change>(
        `
      insert into public.subscription_change_request
        (subscription_id, source_plan_id, target_plan_id, change_type, status, requested_by, idempotency_key, quote_digest, quote, correlation_id)
      values ($1,$2,$3,'UPGRADE','PAYMENT_PENDING',$4,$5,$6,$7,$8) returning *
    `,
        [
          subscription,
          sub.current_plan_id,
          current.target_plan_id,
          user,
          key,
          quoteDigest,
          quote.amounts,
          quote.correlation_id,
        ],
      )
    ).rows[0];
    const attempt = (
      await db.query<{ payment_attempt_id: string }>(
        `insert into public.payment_attempt (change_request_id, idempotency_key, status, amount, currency)
         values ($1,$2,'PENDING',$3,'VND') returning payment_attempt_id`,
        [
          change.change_request_id,
          randomUUID(),
          quote.amounts.final_payable_amount,
        ],
      )
    ).rows[0];
    await event(db, sub, {
      correlation: change.correlation_id,
      user,
      request: change.change_request_id,
      type: "UPGRADE_CONFIRMED",
      after: change.status,
    });
    return {
      data: checkoutStatus(change, attempt.payment_attempt_id),
      correlation: change.correlation_id,
      created: true,
    };
  });
}

export function getUpgrade(user: string, request: string) {
  return billingTransaction(async (db) => {
    const lookup = await changeById(db, request);
    const sub = await scope(
      db,
      { subscription: lookup.subscription_id },
      user,
      false,
    );
    const change = await changeById(db, request);
    return {
      data: await asStatus(db, sub, change),
      correlation: change.correlation_id,
    };
  });
}

export function retryPayment(user: string, request: string, key: string) {
  return billingTransaction(async (db) => {
    const lookup = await changeById(db, request);
    const sub = await scope(
      db,
      { subscription: lookup.subscription_id },
      user,
      true,
    );
    const change = await changeById(db, request);
    const existing = (
      await db.query<{ change_request_id: string; payment_attempt_id: string }>(
        "select change_request_id, payment_attempt_id from public.payment_attempt where idempotency_key = $1",
        [key],
      )
    ).rows[0];
    if (existing) {
      if (existing.change_request_id !== request) throw idempotencyConflict();
      return {
        data: checkoutStatus(change, existing.payment_attempt_id),
        correlation: change.correlation_id,
        created: false,
      };
    }
    if (change.status !== "PAYMENT_FAILED") throw invalidState();
    checkEligibility(sub);
    const retried = await db.query<{ payment_attempt_id: string }>(
      `
      insert into public.payment_attempt (change_request_id, idempotency_key, status, amount, currency)
      values ($1,$2,'PENDING',$3,'VND') on conflict (idempotency_key) do nothing returning payment_attempt_id
    `,
      [request, key, change.quote.final_payable_amount],
    );
    if (!retried.rowCount) throw idempotencyConflict();
    await db.query(
      "update public.subscription_change_request set status = 'PAYMENT_PENDING' where change_request_id = $1",
      [request],
    );
    await event(db, sub, {
      correlation: change.correlation_id,
      user,
      request,
      type: "PAYMENT_RETRIED",
      before: change.status,
      after: "PAYMENT_PENDING",
    });
    return {
      data: checkoutStatus(change, retried.rows[0].payment_attempt_id),
      correlation: change.correlation_id,
      created: true,
    };
  });
}

export function getCheckout(user: string, attemptId: string) {
  return billingTransaction(async (db) => {
    const lookup = await attemptById(db, attemptId);
    await scope(db, { subscription: lookup.subscription_id }, user, false);
    const attempt = await attemptById(db, attemptId);
    const { quote } = await changeById(db, attempt.change_request_id);
    const data: SandboxCheckout = {
      amount: Number(attempt.amount),
      currency: attempt.currency,
      change_request_id: attempt.change_request_id,
      pending: attempt.status === "PENDING",
      billable_members: quote.billable_members,
      cycle_ends_at: quote.cycle_ends_at,
    };
    return data;
  });
}

async function originalCallbackOutcome(
  db: PoolClient,
  attemptId: string,
): Promise<CallbackOutcome | undefined> {
  const { rows } = await db.query<{ scr_status: CallbackOutcome }>(
    "select scr_status from public.payment_callback_outcome where payment_attempt_id = $1",
    [attemptId],
  );
  return rows[0]?.scr_status;
}

function saveCallbackOutcome(db: PoolClient, attemptId: string, status: CallbackOutcome) {
  return db.query(
    "insert into public.payment_callback_outcome (payment_attempt_id, scr_status) values ($1, $2)",
    [attemptId, status],
  );
}

async function createPendingActivation(db: PoolClient, request: string) {
  const { rows: [activation] } = await db.query<{ activation_id: string }>(
    `insert into public.entitlement_activation (change_request_id, status, completed_at)
     values ($1, 'PENDING', null) returning activation_id`,
    [request],
  );
  return activation.activation_id;
}

async function recordWebhook(result: PaymentResult) {
  return billingTransaction(async (db) => {
    const lookup = await attemptById(db, result.payment_attempt_id);
    const sub = await scope(
      db,
      { subscription: lookup.subscription_id },
      null,
      true,
    );
    const attempt = await attemptById(db, result.payment_attempt_id);
    const change = await changeById(db, attempt.change_request_id);
    if (
      result.amount !== Number(attempt.amount) ||
      result.currency !== attempt.currency ||
      result.invoice_id !== attempt.invoice_id
    )
      throw mismatch();

    const payloadDigest = digest(
      JSON.stringify([
        result.payment_attempt_id,
        result.provider_transaction_id,
        result.invoice_id,
        result.result,
        result.amount,
        result.currency,
      ]),
    );
    const receipt = await db.query(
      `
      insert into public.payment_webhook_receipt (provider_event_id, payment_attempt_id, payload_digest)
      values ($1,$2,$3) on conflict (provider_event_id) do nothing
    `,
      [result.event_id, result.payment_attempt_id, payloadDigest],
    );
    const duplicate = receipt.rowCount === 0 || attempt.status !== "PENDING";
    if (receipt.rowCount === 0) {
      const saved = (
        await db.query<{ payload_digest: string }>(
          "select payload_digest from public.payment_webhook_receipt where provider_event_id = $1",
          [result.event_id],
        )
      ).rows[0];
      if (saved.payload_digest !== payloadDigest) throw mismatch();
    }
    if (duplicate) {
      if (
        attempt.status !== result.result ||
        attempt.provider_transaction_id !== result.provider_transaction_id
      )
        throw mismatch();
      return {
        change,
        duplicate,
        outcome: await originalCallbackOutcome(db, attempt.payment_attempt_id),
      };
    }
    if (change.status !== "PAYMENT_PENDING") throw mismatch();
    const state =
      result.result === "SUCCESSFUL" ? "ACTIVATION_PENDING" : "PAYMENT_FAILED";
    try {
      await db.query(
        `
        update public.payment_attempt set status = $2, provider_transaction_id = $3, confirmed_at = now()
        where payment_attempt_id = $1
      `,
        [
          result.payment_attempt_id,
          result.result,
          result.provider_transaction_id,
        ],
      );
    } catch (error) {
      if ((error as { code?: string }).code === "23505") throw mismatch();
      throw error;
    }
    await db.query(
      "update public.subscription_change_request set status = $2 where change_request_id = $1",
      [change.change_request_id, state],
    );
    const outcome = state === "PAYMENT_FAILED" ? state : undefined;
    if (outcome) await saveCallbackOutcome(db, attempt.payment_attempt_id, outcome);
    else await createPendingActivation(db, change.change_request_id);

    await event(db, sub, {
      correlation: change.correlation_id,
      request: change.change_request_id,
      type:
        result.result === "SUCCESSFUL" ? "PAYMENT_VERIFIED" : "PAYMENT_FAILED",
      before: change.status,
      after: state,
      details: {
        payment_attempt_id: attempt.payment_attempt_id,
        provider_event_id: result.event_id,
        provider_occurred_at: result.occurred_at,
      },
    });
    return { change, duplicate, outcome };
  });
}

export function activateUpgrade(
  request: string,
  user: string | null,
  idempotencyKey: string | null = null,
) {
  return billingTransaction(async (db) => {
    const lookup = await changeById(db, request);
    const sub = await scope(
      db,
      { subscription: lookup.subscription_id },
      user,
      true,
    );
    const change = await changeById(db, request);
    if (
      change.status === "APPLIED" ||
      (!user && change.status !== "ACTIVATION_PENDING")
    ) {
      return {
        data: await asStatus(db, sub, change),
        correlation: change.correlation_id,
      };
    }
    if (
      change.status !== "ACTIVATION_PENDING" &&
      change.status !== "ACTIVATION_FAILED"
    )
      throw invalidState();
    if (idempotencyKey) {
      const previousAttempt = await db.query(
        `select 1 from public.entitlement_activation
         where change_request_id = $1 and idempotency_key = $2`,
        [request, idempotencyKey],
      );
      if (previousAttempt.rowCount)
        return {
          data: await asStatus(db, sub, change),
          correlation: change.correlation_id,
        };
    }
    const verified = (
      await db.query<{
        paid_attempt_id: string | null;
        pending_activation_id: string | null;
        available: boolean;
        tried: boolean;
      }>(
        `
      select (select payment_attempt_id from public.payment_attempt
              where change_request_id = $1 and status = 'SUCCESSFUL') paid_attempt_id,
             (select activation_id from public.entitlement_activation
              where change_request_id = $1 and status = 'PENDING') pending_activation_id,
             exists(select 1 from public.plan where plan_id = $2 and status = 'ACTIVE') and
               (select count(*) from public.plan_entitlement where plan_id = $2) = 19 available,
             exists(select 1 from public.entitlement_activation
                    where change_request_id = $1 and status <> 'PENDING') tried
    `,
        [request, change.target_plan_id],
      )
    ).rows[0];
    if (!verified.paid_attempt_id) throw invalidState();
    if (change.status === "ACTIVATION_PENDING" && !verified.pending_activation_id)
      throw invalidState();

    // Only the original pending attempt may determine the payment callback outcome.
    const original = change.status === "ACTIVATION_PENDING" && !verified.tried;
    const activationId = verified.pending_activation_id ?? await createPendingActivation(db, request);

    const simulateFailure =
      sub.slug ===
        process.env.APPROVEFLOW_DEMO_FAIL_FIRST_ACTIVATION_WORKSPACE &&
      !verified.tried;
    const canActivate =
      verified.available &&
      sub.current_plan_id === change.source_plan_id &&
      sub.status === "ACTIVE" &&
      !sub.has_overdue_invoice &&
      !simulateFailure;
    const state = canActivate ? "APPLIED" : "ACTIVATION_FAILED";
    const finalized = await db.query(
      `
      update public.entitlement_activation
      set status = $2, failure_reason_code = $3, idempotency_key = coalesce(idempotency_key, $4),
          completed_at = clock_timestamp()
      where activation_id = $1 and status = 'PENDING'
    `,
      [
        activationId,
        canActivate ? "APPLIED" : "FAILED",
        canActivate
          ? null
          : simulateFailure
            ? "DEMO_ADAPTER_FAILURE"
            : "ENTITLEMENTS_UNAVAILABLE",
        idempotencyKey,
      ],
    );
    if (!finalized.rowCount) throw invalidState();
    if (canActivate) {
      await db.query(
        "update public.subscription set current_plan_id = $2 where subscription_id = $1",
        [sub.subscription_id, change.target_plan_id],
      );
      sub.current_plan_id = change.target_plan_id;
    }
    await db.query(
      `
      update public.subscription_change_request
      set status = $2, completed_at = case when $2 = 'APPLIED' then now() else null end
      where change_request_id = $1
    `,
      [request, state],
    );
    await event(db, sub, {
      correlation: change.correlation_id,
      user: user ?? undefined,
      request,
      type: canActivate ? "ENTITLEMENTS_APPLIED" : "ACTIVATION_FAILED",
      before: change.status,
      after: state,
      details: { current_plan_id: sub.current_plan_id },
    });
    if (original) await saveCallbackOutcome(db, verified.paid_attempt_id, state);
    return {
      data: await asStatus(db, sub, { ...change, status: state }),
      correlation: change.correlation_id,
    };
  });
}

async function readCallbackOutcome(attemptId: string, waitForOriginal: boolean, signal: AbortSignal) {
  const deadline = Date.now() + (waitForOriginal ? 4_000 : 0);
  for (;;) {
    const outcome = await billingTransaction((db) => originalCallbackOutcome(db, attemptId));
    if (outcome) return outcome;
    const remaining = deadline - Date.now();
    if (remaining <= 0 || signal.aborted) break;
    await delay(Math.min(remaining, 150), undefined, { signal });
  }
  throw new BillingError(
    500,
    "PAYMENT_CALLBACK_PROCESSING_FAILED",
    "The original callback result is unavailable. Please retry.",
  );
}

export async function processPaymentResult(result: PaymentResult, signal: AbortSignal) {
  const { change, duplicate, outcome } = await recordWebhook(result);
  if (!duplicate && !outcome) await activateUpgrade(change.change_request_id, null);
  const status = outcome ?? await readCallbackOutcome(
    result.payment_attempt_id,
    duplicate && change.status === "ACTIVATION_PENDING",
    signal,
  );
  return {
    data: {
      result: duplicate ? "DUPLICATE_CALLBACK" : "ACCEPTED",
      status,
      change_request_id: change.change_request_id,
    },
    correlation: change.correlation_id,
  };
}
