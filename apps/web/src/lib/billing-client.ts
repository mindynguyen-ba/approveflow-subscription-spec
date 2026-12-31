import type { SubscriptionContext } from "./billing-types";

export class BillingResponseError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export async function billingRequest<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch("/api" + path, {
    cache: "no-store",
    ...options,
  });
  const data = await response.json();
  if (response.status === 401 && data.error_code === "AUTH_SESSION_REQUIRED" && typeof window !== "undefined")
    window.dispatchEvent(new window.Event("approveflow:billing-session-expired"));
  if (!response.ok)
    throw new BillingResponseError(
      response.status,
      data.error_code,
      data.message,
    );
  return data as T;
}

export function billingPost(data: Record<string, unknown>): RequestInit {
  return {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  };
}

export type BillingConnection =
  | { state: "preview" | "loading" | "sign-in" | "forbidden" | "error" }
  | { state: "ready"; context: SubscriptionContext };
