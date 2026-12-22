/** The real CRM over HTTPS. Server only: it holds the API key. */
import { CrmError, type CrmClient, type CrmErrorCode } from "./client";
import { parse, type Schema, ValidationError } from "./schema";
import {
  catalogSchema,
  designRequestResultSchema,
  installationSlotsSchema,
  orderStatusSchema,
  priceQuoteSchema,
  uploadTargetSchema,
} from "./types";

type Config = { url?: string; key?: string; timeoutMs?: number; fetch?: typeof fetch };
type Call = { method?: "GET" | "POST"; body?: unknown; headers?: Record<string, string>; revalidate?: number };

const codes: Record<number, CrmErrorCode> = { 400: "invalid", 401: "auth", 403: "auth", 404: "not-found", 409: "conflict", 422: "invalid", 429: "rate-limited" };

export function createHttpCrm({ url, key, timeoutMs = 10_000, fetch: send = fetch }: Config): CrmClient {
  async function request(path: string, { method = "GET", body, headers, revalidate }: Call = {}): Promise<unknown> {
    if (!url || !key) throw new CrmError("config", "CRM_MODE is http but CRM_API_URL or CRM_API_KEY is not set.");
    if (!url.startsWith("https://") && !/^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(url)) {
      throw new CrmError("config", "CRM_API_URL must use https, or the key would travel unprotected.");
    }
    const what = `CRM ${method} ${path.split("?")[0]}`;
    let response: Response;
    let raw: string;
    try {
      response = await send(`${url.replace(/\/+$/, "")}${path}`, {
        method,
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${key}`,
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
          ...headers,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
        ...(revalidate === undefined ? { cache: "no-store" as const } : { next: { revalidate } }),
      });
      raw = await response.text();
    } catch (error) {
      const name = (error as Error)?.name;
      if (name === "TimeoutError" || name === "AbortError") throw new CrmError("timeout", `${what} did not answer within ${timeoutMs} ms.`);
      throw new CrmError("network", `${what} could not be reached: ${(error as Error)?.message}`);
    }
    let data: unknown;
    try {
      data = raw ? JSON.parse(raw) : undefined;
    } catch {
      if (response.ok) throw new CrmError("bad-response", `${what} did not return JSON.`, response.status);
    }
    if (!response.ok) {
      const detail = (data as { error?: { message?: unknown } } | undefined)?.error?.message;
      throw new CrmError(codes[response.status] ?? "unavailable", `${what} failed with ${response.status}${typeof detail === "string" ? `: ${detail}` : "."}`, response.status);
    }
    return data;
  }

  async function read<T>(schema: Schema<T>, path: string, call?: Call): Promise<T> {
    const data = await request(path, call);
    try {
      return parse(schema, data);
    } catch (error) {
      if (!(error instanceof ValidationError)) throw error;
      throw new CrmError("bad-response", `CRM ${path.split("?")[0]} answered in an unexpected shape. ${error.message}`);
    }
  }

  return {
    // Cached for five minutes, so pages do not wait on the CRM for every visitor.
    getCatalog: async () => (await read(catalogSchema, "/v1/catalog", { revalidate: 300 })).kits,
    getPriceQuote: (items) => read(priceQuoteSchema, "/v1/price-quotes", { method: "POST", body: { items } }),
    createOrder: (order) =>
      read(orderStatusSchema, "/v1/orders", { method: "POST", body: order, headers: { "Idempotency-Key": order.idempotencyKey } }),
    getPhotoUploadUrl: (file) => read(uploadTargetSchema, "/v1/photo-uploads", { method: "POST", body: file }),
    getOrderStatus: (orderId) => read(orderStatusSchema, `/v1/orders/${encodeURIComponent(orderId)}/status`),
    createDesignRequest: (body) => read(designRequestResultSchema, "/v1/design-requests", { method: "POST", body }),
    getInstallationSlots: async (method) => (await read(installationSlotsSchema, `/v1/installation-slots?method=${method}`)).slots,
    subscribeNewsletter: async (body) => {
      await request("/v1/newsletter-subscriptions", { method: "POST", body });
    },
  };
}
