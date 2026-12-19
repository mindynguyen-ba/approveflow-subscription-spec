import { randomUUID } from "node:crypto";
import { sandboxPaymentMethods, type BillingQuotePreview } from "../../../lib/billing-types";
import {
  authenticate,
  BillingError,
  billingConfig,
  checkSignature,
  clearSession,
  invalidInput,
  objectBody,
  readBody,
  readBytes,
  signature,
  startSession,
  uuidField,
  unavailable,
  verifyOrigin,
} from "../../../lib/server/billing/infrastructure";
import {
  activateUpgrade,
  confirmUpgrade,
  getCheckout,
  getUpgrade,
  previewUpgrade,
  processPaymentResult,
  retryPayment,
  subscriptionContext,
  type PaymentResult,
} from "../../../lib/server/billing/upgrades";

import { isPublicShowcase } from "../../../lib/server/showcase";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ billing: string[] }> };

const endpoints = [
  ["GET", /^workspaces\/([a-z0-9-]+)\/subscription-context$/, "context"],
  ["POST", /^subscriptions\/([^/]+)\/change-previews$/, "preview"],
  ["POST", /^subscriptions\/([^/]+)\/change-requests$/, "confirm"],
  ["GET", /^change-requests\/([^/]+)$/, "status"],
  ["POST", /^change-requests\/([^/]+)\/payment-attempts$/, "retry-payment"],
  [
    "POST",
    /^change-requests\/([^/]+)\/activation-attempts$/,
    "retry-activation",
  ],
  ["POST", /^webhooks\/payment-results$/, "payment-webhook"],
  ["GET", /^sandbox\/payment-attempts\/([^/]+)$/, "checkout"],
  [
    "POST",
    /^sandbox\/payment-attempts\/([^/]+)\/complete$/,
    "simulate-payment",
  ],
  ["POST", /^billing\/session$/, "sign-in"],
  ["POST", /^billing\/session\/end$/, "sign-out"],
] as const;
type Operation = (typeof endpoints)[number][2];

type Result = {
  data: unknown;
  status?: number;
  correlation?: string;
  cookie?: string;
};

export async function GET(request: Request, context: RouteContext) {
  return handle(request, context);
}
export async function POST(request: Request, context: RouteContext) {
  return handle(request, context);
}

async function handle(request: Request, context: RouteContext) {
  const path = (await context.params).billing.join("/");
  const route = endpoints.find(
    ([method, pattern]) => request.method === method && pattern.test(path),
  );
  if (!route)
    return Response.json(
      {
        error_code: "ROUTE_NOT_FOUND",
        message: "This billing action is unavailable.",
      },
      { status: 404 },
    );
  const [, pattern, operation] = route;
  const requestId = randomUUID();
  const headers = new Headers({
    "Cache-Control": "no-store",
    "X-Request-ID": requestId,
  });

  try {
    if (isPublicShowcase()) throw unavailable();
    const result = await execute(
      operation,
      pattern.exec(path)?.[1] ?? "",
      request,
    );
    const status = result.status ?? 200;
    if (result.correlation) headers.set("X-Correlation-ID", result.correlation);
    if (result.cookie) headers.set("Set-Cookie", result.cookie);
    console.info(
      JSON.stringify({
        event: "billing.http",
        operation,
        status,
        request_id: requestId,
        correlation_id: result.correlation,
      }),
    );
    return Response.json(result.data, { status, headers });
  } catch (error) {
    const reported =
      error instanceof BillingError
        ? error
        : new BillingError(
            500,
            operation === "payment-webhook"
              ? "PAYMENT_CALLBACK_PROCESSING_FAILED"
              : "SUB_CONTEXT_UNAVAILABLE",
            "The request could not be completed. Please try again.",
          );
    const databaseCode =
      !(error instanceof BillingError) &&
      typeof (error as { code?: unknown })?.code === "string"
        ? (error as { code: string }).code
        : undefined;
    console.warn(
      JSON.stringify({
        event: "billing.http",
        operation,
        status: reported.status,
        request_id: requestId,
        error_code: reported.code,
        database_code: databaseCode,
      }),
    );
    return Response.json(
      { error_code: reported.code, message: reported.message },
      { status: reported.status, headers },
    );
  }
}

async function execute(
  operation: Operation,
  id: string,
  request: Request,
): Promise<Result> {
  if (operation === "payment-webhook") return handleWebhook(request);
  if (operation === "sign-in")
    return { data: { signed_in: true }, cookie: await startSession(request) };
  if (operation === "sign-out")
    return { data: { signed_in: false }, cookie: clearSession(request) };
  if (request.method === "POST") verifyOrigin(request);
  const user = await authenticate(request);

  if (operation === "context")
    return { data: await subscriptionContext(user, id) };
  const resource = uuidField(id);
  if (operation === "status") return getUpgrade(user, resource);
  if (operation === "checkout")
    return { data: await getCheckout(user, resource) };
  const body = objectBody(await readBody(request));
  if (operation === "preview") {
    const preview = await previewUpgrade(user, resource, body.target_plan_id);
    const quote = preview.data;
    const data: BillingQuotePreview = {
      ...quote,
      subtotal_before_vat: quote.final_payable_amount - quote.vat_amount,
    };
    return { ...preview, data };
  }
  if (operation === "simulate-payment")
    return simulatePayment(user, resource, body);
  const key = uuidField(body.idempotency_key);
  if (operation === "retry-activation")
    return activateUpgrade(resource, user, key);
  if (operation === "retry-payment") {
    const result = await retryPayment(user, resource, key);
    return { ...result, status: result.created ? 201 : 200 };
  }
  if (typeof body.preview_id !== "string" || body.preview_id.length > 8192)
    throw invalidInput();
  const result = await confirmUpgrade(user, resource, body.preview_id, key);
  return { ...result, status: result.created ? 201 : 200 };
}

async function handleWebhook(request: Request): Promise<Result> {
  const timestamp = request.headers.get("x-payment-timestamp") ?? "";
  const proof = request.headers.get("x-payment-signature") ?? "";
  const raw = await readBytes(request);
  const expected = signature(
    billingConfig().callbackSecret,
    Buffer.concat([Buffer.from(`${timestamp}.`), raw]),
  );
  if (
    !/^\d{10}$/.test(timestamp) ||
    Math.abs(Date.now() / 1000 - Number(timestamp)) > 300 ||
    !checkSignature(expected, proof)
  ) {
    throw new BillingError(
      401,
      "PAYMENT_CALLBACK_SIGNATURE_INVALID",
      "The payment signature could not be verified.",
    );
  }

  const body = objectBody(raw.toString("utf8"));
  if (
    typeof body.event_id !== "string" ||
    !/^[A-Za-z0-9:_-]{1,100}$/.test(body.event_id) ||
    typeof body.provider_transaction_id !== "string" ||
    !/^[A-Za-z0-9:_-]{1,100}$/.test(body.provider_transaction_id) ||
    (body.result !== "SUCCESSFUL" && body.result !== "FAILED") ||
    typeof body.currency !== "string" ||
    !/^[A-Z]{3}$/.test(body.currency) ||
    typeof body.amount !== "number" ||
    !Number.isSafeInteger(body.amount) ||
    body.amount < 0 ||
    typeof body.occurred_at !== "string" ||
    !Number.isFinite(Date.parse(body.occurred_at))
  ) {
    throw invalidInput();
  }
  return processPaymentResult(
    {
      event_id: body.event_id,
      provider_transaction_id: body.provider_transaction_id,
      payment_attempt_id: uuidField(body.payment_attempt_id),
      invoice_id: body.invoice_id === null ? null : uuidField(body.invoice_id),
      result: body.result,
      amount: body.amount,
      currency: body.currency,
      occurred_at: body.occurred_at,
    },
    request.signal,
  );
}

async function simulatePayment(
  user: string,
  attempt: string,
  body: Record<string, unknown>,
): Promise<Result> {
  if (body.result !== "SUCCESSFUL" && body.result !== "FAILED")
    throw invalidInput();
  const method = sandboxPaymentMethods.find((option) => option === body.payment_method);
  if (body.payment_method !== undefined && !method) throw invalidInput();
  const checkout = await getCheckout(user, attempt);
  if (!checkout.pending) {
    return { data: { change_request_id: checkout.change_request_id } };
  }
  const { callbackSecret, appOrigin, workspace } = billingConfig();
  const now = new Date();
  const data: PaymentResult = {
    event_id: `sandbox:${attempt}`,
    provider_transaction_id: `sandbox:${attempt}`,
    payment_attempt_id: attempt,
    result: body.result,
    invoice_id: null,
    amount: checkout.amount,
    currency: checkout.currency,
    occurred_at: now.toISOString(),
  };
  const raw = JSON.stringify(data);
  const timestamp = String(Math.floor(now.getTime() / 1000));
  const callback = new Request(
    new URL("/api/webhooks/payment-results", appOrigin),
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-payment-timestamp": timestamp,
        "x-payment-signature": signature(callbackSecret, `${timestamp}.${raw}`),
      },
      body: raw,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    },
  );
  // A protected Preview blocks the sandbox processor from calling through the edge.
  // Dispatch the signed request through the same verified webhook route.
  const response = workspace
    ? await handle(callback, { params: Promise.resolve({ billing: ["webhooks", "payment-results"] }) })
    : await fetch(callback);
  if (!response.ok) {
    throw new BillingError(
      502,
      "SUB_PAYMENT_PROCESSOR_UNAVAILABLE",
      "The demo processor could not deliver the payment result. Check the upgrade status.",
    );
  }
  return {
    data: {
      change_request_id: checkout.change_request_id,
      payment_method: method,
    },
    correlation: response.headers.get("x-correlation-id") ?? undefined,
  };
}
