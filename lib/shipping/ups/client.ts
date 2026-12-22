import "server-only";
import { ShippingError, type CarrierError, type ShippingErrorCode } from "../errors";
import type { UpsConfig } from "./config";

// OAuth client credentials and authenticated JSON requests.
// Spec: github.com/UPS-API/api-documentation, OAuthClientCredentials.yaml

export type ClientOptions = {
  fetch: typeof fetch;
  now: () => number;
  timeoutMs: number;
};

export type UpsRequest = {
  method: "GET" | "POST" | "DELETE";
  path: string;
  body?: unknown;
  headers?: Record<string, string>;
  /** The call creates or cancels something, so a lost answer is ambiguous. */
  changesState?: boolean;
};

const EXPIRY_MARGIN_MS = 60_000;

type Token = { value: string; expiresAt: number };

export function createUpsClient(config: UpsConfig, options: ClientOptions) {
  let cached: Token | undefined;
  let pending: Promise<Token> | undefined;

  const secrets = [
    config.clientId,
    config.clientSecret,
    config.accountNumber,
  ];

  const redact = (text: string) =>
    [...secrets, cached?.value]
      .filter((secret): secret is string => Boolean(secret))
      .reduce((out, secret) => out.replaceAll(secret, "[redacted]"), text);

  async function send(
    path: string,
    init: RequestInit,
    changesState: boolean,
  ): Promise<{ status: number; ok: boolean; json: unknown }> {
    try {
      const response = await options.fetch(config.baseUrl + path, {
        ...init,
        cache: "no-store",
        redirect: "error",
        // Covers reading the body as well as waiting for headers.
        signal: AbortSignal.timeout(options.timeoutMs),
      });
      const text = await response.text();
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        json = undefined;
      }
      return { status: response.status, ok: response.ok, json };
    } catch (error) {
      // The original error is dropped on purpose: it may describe the request.
      const timedOut = (error as { name?: string })?.name === "TimeoutError";
      throw new ShippingError(
        timedOut ? "timeout" : "network",
        timedOut ? "UPS did not answer in time" : "Could not reach UPS",
        { outcomeUnknown: changesState },
      );
    }
  }

  function failure(status: number, json: unknown, changesState: boolean) {
    const raw = (json as { response?: { errors?: unknown } })?.response?.errors;
    const carrierErrors: CarrierError[] = (Array.isArray(raw) ? raw : []).map(
      (e: { code?: unknown; message?: unknown }) => ({
        code: redact(String(e?.code ?? "")),
        message: redact(String(e?.message ?? "")),
      }),
    );

    let code: ShippingErrorCode = "rejected";
    if (status === 401 || status === 403) code = "auth";
    else if (status === 404) code = "not_found";
    else if (status === 429) code = "rate_limited";
    else if (status >= 500) code = "server";

    const detail = carrierErrors.map((e) => `${e.code} ${e.message}`).join("; ");
    return new ShippingError(
      code,
      `UPS request failed with HTTP ${status}${detail ? `: ${detail}` : ""}`,
      { status, carrierErrors, outcomeUnknown: changesState && status >= 500 },
    );
  }

  async function fetchToken(): Promise<Token> {
    const basic = Buffer.from(
      `${config.clientId}:${config.clientSecret}`,
    ).toString("base64");
    const requestedAt = options.now();

    const { status, ok, json } = await send(
      "/security/v1/oauth/token",
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${basic}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: "grant_type=client_credentials",
      },
      false,
    );
    if (!ok) throw failure(status, json, false);

    const data = json as { access_token?: unknown; expires_in?: unknown };
    const lifetime = Number(data?.expires_in); // UPS sends seconds as a string
    if (typeof data?.access_token !== "string" || !(lifetime > 0)) {
      throw new ShippingError("invalid_response", "UPS sent no usable token");
    }
    return {
      value: data.access_token,
      expiresAt: requestedAt + lifetime * 1000 - EXPIRY_MARGIN_MS,
    };
  }

  async function getToken(): Promise<string> {
    if (cached && options.now() < cached.expiresAt) return cached.value;
    // Concurrent callers share one token request.
    pending ??= fetchToken().finally(() => {
      pending = undefined;
    });
    cached = await pending;
    return cached.value;
  }

  async function request(req: UpsRequest): Promise<unknown> {
    const changesState = req.changesState ?? false;

    const attempt = async () => {
      const token = await getToken();
      const result = await send(
        req.path,
        {
          method: req.method,
          headers: {
            ...req.headers,
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
            ...(req.body ? { "Content-Type": "application/json" } : {}),
          },
          body: req.body ? JSON.stringify(req.body) : undefined,
        },
        changesState,
      );
      return { token, ...result };
    };

    let result = await attempt();
    // A 401 means UPS did not act, so one retry with a new token is safe.
    if (result.status === 401) {
      if (cached?.value === result.token) cached = undefined;
      result = await attempt();
    }

    if (!result.ok) throw failure(result.status, result.json, changesState);
    if (result.json === undefined) {
      throw new ShippingError("invalid_response", "UPS sent an unreadable reply", {
        status: result.status,
        outcomeUnknown: changesState,
      });
    }
    return result.json;
  }

  return { request };
}
