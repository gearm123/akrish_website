import { describe, expect, it, vi } from "vitest";
import type { Party, ShipmentRequest } from "../types";
import { createUpsProvider, ShippingError } from "./index";

const env = {
  UPS_ENABLED: "true",
  UPS_CLIENT_ID: "test-client-id",
  UPS_CLIENT_SECRET: "test-client-secret",
  UPS_ACCOUNT_NUMBER: "A1B2C3",
};

const shipper: Party = {
  name: "Shop",
  attentionName: "Sender",
  phone: "+972 3-000-0000",
  address: { lines: ["1 Test St"], city: "Haifa", countryCode: "IL" },
};
const buyer: Party = {
  name: "Buyer",
  address: {
    lines: ["2 Test Ave"],
    city: "New York",
    stateCode: "NY",
    postalCode: "10001",
    countryCode: "US",
    residential: true,
  },
};
const parcels = [{ weightKg: 2.5 }];

const shipmentRequest: ShipmentRequest = {
  from: shipper,
  to: buyer,
  parcels,
  serviceCode: "65",
  dutiesPaidBy: "shipper",
  customs: {
    invoiceNumber: "INV-1",
    invoiceDate: "2026-12-22",
    reasonForExport: "SALE",
    currency: "USD",
    lines: [
      {
        description: "Floor mat set for a passenger vehicle, five pieces",
        quantity: 1,
        unitCode: "SET",
        unitValue: 120,
        originCountryCode: "IL",
      },
    ],
  },
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });
const token = (value = "token-1") =>
  json({ access_token: value, expires_in: "14399" });
const rates = () =>
  json({
    RateResponse: {
      RatedShipment: {
        Service: { Code: "65" },
        TotalCharges: { CurrencyCode: "USD", MonetaryValue: "50.10" },
      },
    },
  });
const shipped = () =>
  json({
    ShipmentResponse: {
      ShipmentResults: {
        ShipmentIdentificationNumber: "1Z0000000000000001",
        ShipmentCharges: {
          TotalCharges: { CurrencyCode: "USD", MonetaryValue: "80.00" },
        },
        PackageResults: {
          TrackingNumber: "1Z0000000000000001",
          ShippingLabel: {
            ImageFormat: { Code: "GIF" },
            GraphicImage: "bGFiZWw=",
          },
        },
        Form: {
          Image: { ImageFormat: { Code: "PDF" }, GraphicImage: "aW52" },
        },
      },
    },
  });

type Reply = Response | Error;

/** Answers calls in order; an unexpected extra call fails the test. */
function setup(replies: Reply[], overrides: Record<string, string> = {}) {
  let time = 0;
  const fetch = vi.fn<typeof globalThis.fetch>(async () => {
    const reply = replies.shift();
    if (!reply) throw new Error("unexpected call");
    if (reply instanceof Error) throw reply;
    return reply;
  });
  const provider = createUpsProvider({
    env: { ...env, ...overrides },
    fetch,
    now: () => time,
  });
  const call = (index: number) => {
    const [url, init] = fetch.mock.calls[index];
    return {
      url: String(url),
      method: init?.method,
      headers: init?.headers as Record<string, string>,
      body: init?.body as string | undefined,
    };
  };
  return {
    provider,
    fetch,
    call,
    advance: (ms: number) => {
      time += ms;
    },
  };
}

const failureOf = async (promise: Promise<unknown>) => {
  const error = await promise.then(
    () => undefined,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(ShippingError);
  return error as ShippingError;
};

describe("disabled", () => {
  it.each(["false", "", "TRUE"])(
    "makes no network call when UPS_ENABLED is %j",
    async (flag) => {
      const { provider, fetch } = setup([], { UPS_ENABLED: flag });
      const results = await Promise.all([
        provider.getRates({ from: shipper, to: buyer, parcels }),
        provider.validateAddress(buyer.address),
        provider.validateAddress(shipper.address),
        provider.createShipment(shipmentRequest),
        provider.voidShipment("1Z0000000000000001"),
        provider.trackPackage("1Z0000000000000001"),
      ]);
      for (const result of results) {
        expect(result).toMatchObject({ available: false, reason: "disabled" });
      }
      expect(fetch).not.toHaveBeenCalled();
    },
  );
});

describe("configuration", () => {
  it("reports a missing credential without calling UPS", async () => {
    const { provider, fetch } = setup([], { UPS_CLIENT_SECRET: "" });
    const error = await failureOf(provider.trackPackage("1Z0000000000000001"));
    expect(error.code).toBe("config");
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    ["sandbox", "https://wwwcie.ups.com/"],
    ["production", "https://onlinetools.ups.com/"],
  ])("uses the %s host", async (UPS_ENV, host) => {
    const { provider, call } = setup([token(), rates()], { UPS_ENV });
    await provider.getRates({ from: shipper, to: buyer, parcels });
    expect(call(0).url.startsWith(host)).toBe(true);
    expect(call(1).url.startsWith(host)).toBe(true);
  });
});

describe("token", () => {
  const request = { from: shipper, to: buyer, parcels };

  it("is requested with client credentials, shared, and renewed on expiry", async () => {
    const { provider, fetch, call, advance } = setup([
      token("token-1"),
      rates(),
      rates(),
      token("token-2"),
      rates(),
    ]);
    await Promise.all([
      provider.getRates(request),
      provider.getRates(request),
    ]);
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(call(0)).toMatchObject({
      url: "https://wwwcie.ups.com/security/v1/oauth/token",
      body: "grant_type=client_credentials",
    });
    expect(call(0).headers.Authorization).toBe(
      `Basic ${Buffer.from("test-client-id:test-client-secret").toString("base64")}`,
    );

    advance(14399 * 1000);
    await provider.getRates(request);
    expect(call(4).headers.Authorization).toBe("Bearer token-2");
  });

  it("is replaced once after a 401", async () => {
    const { provider, call } = setup([
      token("old"),
      json({}, 401),
      token("new"),
      rates(),
    ]);
    await provider.getRates(request);
    expect(call(3).headers.Authorization).toBe("Bearer new");
  });
});

describe("operations", () => {
  it("getRates shops all services and normalizes a single result", async () => {
    const { provider, call } = setup([token(), rates()]);
    const result = await provider.getRates({
      from: shipper,
      to: buyer,
      parcels,
    });
    expect(result).toEqual({
      available: true,
      data: [{ serviceCode: "65", total: { amount: 50.1, currency: "USD" } }],
    });
    expect(call(1).url).toContain("/api/rating/v2409/Shop");
    const shipment = JSON.parse(call(1).body!).RateRequest.Shipment;
    expect(shipment.Shipper.ShipperNumber).toBe("A1B2C3");
    expect(shipment.Package[0].PackagingType.Code).toBe("02");
  });

  it("createShipment sends customs data and returns label and invoice", async () => {
    const { provider, call } = setup([token(), shipped()]);
    const result = await provider.createShipment(shipmentRequest);
    expect(result).toMatchObject({
      available: true,
      data: {
        shipmentId: "1Z0000000000000001",
        packages: [{ label: { format: "GIF", base64: "bGFiZWw=" } }],
        customsInvoice: { format: "PDF", base64: "aW52" },
        charges: { amount: 80, currency: "USD" },
      },
    });

    const { Shipment } = JSON.parse(call(1).body!).ShipmentRequest;
    expect(Shipment.Package[0].Packaging.Code).toBe("02");
    expect(Shipment.Shipper.Phone.Number).toBe("97230000000");
    expect(
      Shipment.PaymentInformation.ShipmentCharge.map(
        (c: { Type: string }) => c.Type,
      ),
    ).toEqual(["01", "02"]);
    const forms = Shipment.ShipmentServiceOptions.InternationalForms;
    expect(forms).toMatchObject({
      FormType: ["01"],
      InvoiceDate: "20261222",
      Contacts: { SoldTo: { AttentionName: "Buyer" } },
    });
    expect(forms.Product[0].Description).toHaveLength(2);
  });

  it("createShipment rejects a bad parcel before shipping", async () => {
    const { provider, fetch } = setup([]);
    const error = await failureOf(
      provider.createShipment({
        ...shipmentRequest,
        parcels: [{ weightKg: 0 }],
      }),
    );
    expect(error.code).toBe("invalid_request");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("validateAddress reads the verdict and candidates", async () => {
    const { provider } = setup([
      token(),
      json({
        XAVResponse: {
          AmbiguousAddressIndicator: "",
          Candidate: {
            AddressClassification: { Code: "2" },
            AddressKeyFormat: {
              AddressLine: "2 TEST AVE",
              PoliticalDivision2: "NEW YORK",
              PoliticalDivision1: "NY",
              PostcodePrimaryLow: "10001",
              PostcodeExtendedLow: "1234",
              CountryCode: "US",
            },
          },
        },
      }),
    ]);
    expect(await provider.validateAddress(buyer.address)).toMatchObject({
      data: {
        status: "ambiguous",
        classification: "residential",
        candidates: [{ lines: ["2 TEST AVE"], postalCode: "10001-1234" }],
      },
    });
  });

  it("validateAddress is unsupported outside the US and Puerto Rico", async () => {
    const { provider, fetch } = setup([]);
    expect(await provider.validateAddress(shipper.address)).toMatchObject({
      available: false,
      reason: "unsupported",
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("voidShipment calls the cancel endpoint", async () => {
    const { provider, call } = setup([
      token(),
      json({
        VoidShipmentResponse: {
          SummaryResult: { Status: { Code: "1", Description: "Voided" } },
        },
      }),
    ]);
    expect(await provider.voidShipment("1z0000000000000001")).toMatchObject({
      data: { voided: true },
    });
    expect(call(1)).toMatchObject({
      method: "DELETE",
      url: "https://wwwcie.ups.com/api/shipments/v2409/void/cancel/1Z0000000000000001",
    });
  });

  it("trackPackage maps status, delivery and events", async () => {
    const { provider, call } = setup([
      token(),
      json({
        trackResponse: {
          shipment: [
            {
              package: [
                {
                  trackingNumber: "1Z0000000000000001",
                  currentStatus: { description: "Delivered " },
                  deliveryDate: [{ type: "DEL", date: "20261220" }],
                  activity: [
                    {
                      date: "20261220",
                      time: "142500",
                      status: { description: "DELIVERED" },
                    },
                  ],
                },
              ],
            },
          ],
        },
      }),
    ]);
    expect(await provider.trackPackage("1Z0000000000000001")).toMatchObject({
      data: {
        status: "Delivered",
        delivered: true,
        deliveryDate: "2026-12-20",
        events: [{ date: "2026-12-20", time: "14:25:00" }],
      },
    });
    expect(call(1).headers).toHaveProperty("transId");
    expect(call(1).headers).toHaveProperty("transactionSrc");
  });

  it("trackPackage rejects input that could alter the URL", async () => {
    const { provider, fetch } = setup([]);
    const error = await failureOf(provider.trackPackage("../../void"));
    expect(error.code).toBe("invalid_request");
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("errors", () => {
  const timeout = () =>
    Object.assign(new Error("aborted"), { name: "TimeoutError" });

  it("marks a timed-out shipment as outcome unknown and does not retry", async () => {
    const { provider, fetch } = setup([token(), timeout()]);
    const error = await failureOf(provider.createShipment(shipmentRequest));
    expect(error).toMatchObject({ code: "timeout", outcomeUnknown: true });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("aborts a call that exceeds the timeout", async () => {
    const provider = createUpsProvider({
      env,
      timeoutMs: 10,
      fetch: (_url, init) =>
        new Promise((_resolve, reject) => {
          // Keeps the event loop alive while the unref'd abort timer runs.
          const keepAlive = setTimeout(() => {}, 1000);
          init!.signal!.addEventListener("abort", () => {
            clearTimeout(keepAlive);
            reject(init!.signal!.reason);
          });
        }),
    });
    const error = await failureOf(provider.trackPackage("1Z0000000000000001"));
    expect(error.code).toBe("timeout");
  });

  it.each([
    [400, "rejected"],
    [403, "auth"],
    [429, "rate_limited"],
    [500, "server"],
  ])("types HTTP %i as %s", async (status, code) => {
    const { provider } = setup([token(), json({}, status)]);
    const error = await failureOf(provider.trackPackage("1Z0000000000000001"));
    expect(error).toMatchObject({ code, status });
  });

  it("never leaks credentials or the token", async () => {
    const echoed = "test-client-id test-client-secret A1B2C3 token-1";
    const log = vi.spyOn(console, "log");
    const warn = vi.spyOn(console, "warn");
    const logError = vi.spyOn(console, "error");
    const { provider } = setup([
      token(),
      json({ response: { errors: [{ code: "1", message: echoed }] } }, 400),
    ]);
    const error = await failureOf(provider.trackPackage("1Z0000000000000001"));
    const exposed = `${error.stack} ${JSON.stringify(error)}`;
    for (const secret of echoed.split(" ")) {
      expect(exposed).not.toContain(secret);
    }
    for (const spy of [log, warn, logError]) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});
