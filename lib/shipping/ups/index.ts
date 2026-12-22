import "server-only";
import { randomUUID } from "node:crypto";
import { ShippingError } from "../errors";
import type { ShippingProvider, ShippingResult } from "../types";
import { createUpsClient, type ClientOptions } from "./client";
import { isUpsEnabled, readUpsConfig, type Env, type UpsConfig } from "./config";
import { addressBody, rateBody, shipmentBody } from "./requests";
import {
  parseAddress,
  parseRates,
  parseShipment,
  parseTracking,
  parseVoid,
} from "./responses";

export * from "../errors";
export type * from "../types";

export type UpsProviderOptions = Partial<ClientOptions> & { env?: Env };

const API_VERSION = "v2409";
// Street-level validation covers only these (AddressValidation.yaml).
const VALIDATION_COUNTRIES = ["US", "PR"];

export function createUpsProvider(
  options: UpsProviderOptions = {},
): ShippingProvider {
  const env = options.env ?? process.env;
  let session:
    | { config: UpsConfig; client: ReturnType<typeof createUpsClient> }
    | undefined;

  function connect() {
    if (!session) {
      const config = readUpsConfig(env);
      const client = createUpsClient(config, {
        fetch: options.fetch ?? fetch,
        now: options.now ?? Date.now,
        timeoutMs: options.timeoutMs ?? 15_000,
      });
      session = { config, client };
    }
    return session;
  }

  /** Every operation goes through here, so a disabled UPS never reaches the network. */
  async function run<T>(
    operation: (s: ReturnType<typeof connect>) => Promise<T>,
  ): Promise<ShippingResult<T>> {
    if (!isUpsEnabled(env)) {
      return {
        available: false,
        reason: "disabled",
        message: "UPS shipping is not available",
      };
    }
    return { available: true, data: await operation(connect()) };
  }

  function identifier(value: string, label: string) {
    const clean = value.trim().toUpperCase();
    if (!/^[A-Z0-9]{7,34}$/.test(clean)) {
      throw new ShippingError("invalid_request", `${label} is not valid`);
    }
    return clean;
  }

  return {
    id: "ups",

    getRates: (request) =>
      run(async ({ config, client }) => {
        const option = request.serviceCode ? "Rate" : "Shop";
        return parseRates(
          await client.request({
            method: "POST",
            path: `/api/rating/${API_VERSION}/${option}`,
            body: rateBody(request, config.accountNumber),
          }),
        );
      }),

    async validateAddress(address) {
      if (
        isUpsEnabled(env) &&
        !VALIDATION_COUNTRIES.includes(address.countryCode)
      ) {
        return {
          available: false,
          reason: "unsupported",
          message: "UPS validates addresses in the US and Puerto Rico only",
        };
      }
      return run(async ({ client }) =>
        parseAddress(
          await client.request({
            method: "POST",
            // 3 = validation and classification
            path: "/api/addressvalidation/v2/3",
            body: addressBody(address),
          }),
        ),
      );
    },

    createShipment: (request) =>
      run(async ({ config, client }) =>
        parseShipment(
          await client.request({
            method: "POST",
            path: `/api/shipments/${API_VERSION}/ship`,
            body: shipmentBody(request, config.accountNumber),
            changesState: true,
          }),
        ),
      ),

    voidShipment: (shipmentId) =>
      run(async ({ client }) =>
        parseVoid(
          await client.request({
            method: "DELETE",
            path: `/api/shipments/${API_VERSION}/void/cancel/${identifier(shipmentId, "Shipment id")}`,
            changesState: true,
          }),
        ),
      ),

    trackPackage: (trackingNumber) =>
      run(async ({ client }) => {
        const number = identifier(trackingNumber, "Tracking number");
        return parseTracking(
          await client.request({
            method: "GET",
            path: `/api/track/v1/details/${number}?locale=en_US`,
            headers: {
              transId: randomUUID().replaceAll("-", ""),
              transactionSrc: "storefront",
            },
          }),
          number,
        );
      }),
  };
}

/** Shared instance, so the OAuth token is cached across requests. */
export const ups = createUpsProvider();
