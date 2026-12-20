import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { Pool, type PoolClient } from "pg";

export class BillingError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const invalidInput = () =>
  new BillingError(
    400,
    "INVALID_REQUEST",
    "Check the request details and try again.",
  );
export const unavailable = () =>
  new BillingError(
    503,
    "BILLING_UNAVAILABLE",
    "Workspace billing is not connected.",
  );

export function dedicatedBillingWorkspace() {
  const slug = process.env.APPROVEFLOW_DEMO_WORKSPACE_SLUG;
  if (!slug && process.env.VERCEL_ENV !== "preview") return null;
  if (!slug || !/^uat-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 63)
    throw unavailable();
  return slug;
}

export function billingConfig() {
  const database = process.env.APPROVEFLOW_DATABASE_URL;
  const authUrl = process.env.SUPABASE_URL;
  const authKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  const appOrigin = process.env.APPROVEFLOW_APP_ORIGIN;
  const quoteSecret = process.env.APPROVEFLOW_QUOTE_SECRET;
  const callbackSecret = process.env.DEMO_CALLBACK_SECRET;
  if (
    process.env.APPROVEFLOW_DEMO_BILLING !== "1" ||
    !database ||
    !authUrl ||
    !authKey ||
    !appOrigin ||
    !quoteSecret ||
    !callbackSecret ||
    quoteSecret.length < 32 ||
    callbackSecret.length < 32 ||
    quoteSecret === callbackSecret
  ) {
    throw unavailable();
  }
  const workspace = dedicatedBillingWorkspace();
  const authOrigin = new URL(authUrl);
  const origin = new URL(appOrigin);
  let ssl: { ca: string; rejectUnauthorized: true } | undefined;
  if (process.env.VERCEL_ENV === "preview") {
    const project = /^([a-z0-9]{20})\.supabase\.co$/.exec(authOrigin.hostname)?.[1];
    const target = new URL(database);
    const ca = process.env.APPROVEFLOW_PREVIEW_DB_CA?.trim();
    if (
      !project ||
      authOrigin.protocol !== "https:" ||
      origin.protocol !== "https:" ||
      target.protocol !== "postgresql:" ||
      !/^aws-\d+-[a-z0-9-]+\.pooler\.supabase\.com$/.test(target.hostname) ||
      target.port !== "5432" ||
      target.pathname !== "/postgres" ||
      target.username !== `approveflow_hosted_api.${project}` ||
      !target.password ||
      target.search ||
      !ca?.startsWith("-----BEGIN CERTIFICATE-----")
    ) throw unavailable();
    // URI SSL options can replace node-postgres's explicit trust settings.
    ssl = { ca, rejectUnauthorized: true };
  }
  return {
    database,
    ssl,
    workspace,
    authUrl: authOrigin.origin,
    authKey,
    appOrigin: origin.origin,
    quoteSecret,
    callbackSecret,
  };
}

let pool: Pool | undefined;
export async function billingTransaction<T>(
  work: (db: PoolClient) => Promise<T>,
): Promise<T> {
  if (!pool) {
    const { database, ssl } = billingConfig();
    pool = new Pool({
      connectionString: database,
      ...(ssl && { ssl }),
      max: 5,
      connectionTimeoutMillis: 3000,
    });
  }
  const db = await pool.connect();
  try {
    await db.query("begin");
    await db.query("set local role approveflow_runtime");
    await db.query("set local statement_timeout = '5000ms'");
    await db.query("set local lock_timeout = '3500ms'");
    const result = await work(db);
    await db.query("commit");
    return result;
  } catch (error) {
    await db.query("rollback").catch(() => {});
    throw error;
  } finally {
    db.release();
  }
}

export function digest(text: string) {
  return createHash("sha256").update(text).digest("hex");
}

export function signature(secret: string, text: string | Buffer) {
  return createHmac("sha256", secret).update(text).digest("hex");
}

export function checkSignature(expected: string, received: string) {
  return (
    /^[a-f0-9]{64}$/.test(received) &&
    timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(received, "hex"))
  );
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function uuidField(value: unknown) {
  if (typeof value !== "string" || !uuid.test(value)) throw invalidInput();
  return value.toLowerCase();
}

export async function readBytes(request: Request, limit = 16_384) {
  const reader = request.body?.getReader();
  if (!reader) throw invalidInput();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return Buffer.concat(chunks, total);
      total += value.length;
      if (total > limit) {
        await reader.cancel();
        throw new BillingError(
          413,
          "REQUEST_TOO_LARGE",
          "The request is too large.",
        );
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
}

export async function readBody(request: Request, limit?: number) {
  return (await readBytes(request, limit)).toString("utf8");
}

export function objectBody(raw: string): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw invalidInput();
  }
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw invalidInput();
  return value as Record<string, unknown>;
}

const cookieName = "approveflow_access";

function sessionCookie(value: string, maxAge: number) {
  const secure = billingConfig().appOrigin.startsWith("https:")
    ? "; Secure"
    : "";
  return `${cookieName}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`;
}

export function clearSession(request: Request) {
  verifyOrigin(request);
  return sessionCookie("", 0);
}

export function verifyOrigin(request: Request) {
  const config = billingConfig();
  const origin = request.headers.get("origin");
  if (origin && origin !== config.appOrigin) {
    throw new BillingError(
      403,
      "ORIGIN_FORBIDDEN",
      "Open the workspace to continue.",
    );
  }
  return config;
}

const sessionRequired = () =>
  new BillingError(
    401,
    "AUTH_SESSION_REQUIRED",
    "Sign in to view workspace billing.",
  );

export async function authenticate(request: Request) {
  const { authUrl, authKey } = billingConfig();
  const auth = request.headers.get("authorization");
  const token = auth
    ? /^Bearer ([A-Za-z0-9_.-]+)$/i.exec(auth)?.[1]
    : request.headers
        .get("cookie")
        ?.match(/(?:^|;\s*)approveflow_access=([A-Za-z0-9_.-]+)(?:;|$)/)?.[1];
  if (!token) throw sessionRequired();
  const response = await fetch(`${authUrl}/auth/v1/user`, {
    headers: { apikey: authKey, authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (response.status === 401 || response.status === 403)
    throw sessionRequired();
  if (!response.ok) throw unavailable();
  return uuidField((await response.json()).id);
}

export async function startSession(request: Request) {
  verifyOrigin(request);
  const { authUrl, authKey } = billingConfig();
  const { email, password } = objectBody(await readBody(request, 4096));
  if (
    typeof email !== "string" ||
    email.length > 254 ||
    typeof password !== "string" ||
    !password ||
    password.length > 1024
  )
    throw invalidInput();
  const response = await fetch(`${authUrl}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: authKey, "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (response.status >= 400 && response.status < 500) {
    if (response.status === 429)
      throw new BillingError(
        429,
        "LOGIN_RATE_LIMIT",
        "Try signing in again in a moment.",
      );
    throw new BillingError(
      401,
      "SIGN_IN_FAILED",
      "Check your email and password.",
    );
  }
  if (!response.ok) throw unavailable();
  const { access_token, expires_in } = await response.json();
  if (
    typeof access_token !== "string" ||
    !/^[A-Za-z0-9_.-]+$/.test(access_token) ||
    !Number.isSafeInteger(expires_in) ||
    expires_in <= 0
  )
    throw unavailable();
  return sessionCookie(access_token, Math.min(expires_in, 3600));
}
