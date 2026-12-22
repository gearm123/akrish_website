import "server-only";
import { ShippingError } from "../errors";
import type {
  Address,
  AddressValidation,
  Money,
  Rate,
  Shipment,
  Tracking,
  VoidResult,
} from "../types";

// Reply parsing. UPS replies are untyped input, and some list fields arrive as
// a single object when there is only one item.

/* eslint-disable @typescript-eslint/no-explicit-any */

const list = (value: any): any[] =>
  value === undefined || value === null
    ? []
    : Array.isArray(value)
      ? value
      : [value];

function need<T>(value: T | undefined | null, field: string, changed = false): T {
  if (value === undefined || value === null || value === "") {
    throw new ShippingError("invalid_response", `UPS reply is missing ${field}`, {
      outcomeUnknown: changed,
    });
  }
  return value;
}

function money(charge: any): Money | undefined {
  const amount = Number.parseFloat(charge?.MonetaryValue);
  return Number.isFinite(amount)
    ? { amount, currency: charge.CurrencyCode }
    : undefined;
}

export function parseRates(json: any): Rate[] {
  const rated = list(json?.RateResponse?.RatedShipment);
  need(rated.length || undefined, "RatedShipment");

  return rated.map((r) => {
    const days = Number.parseInt(r.GuaranteedDelivery?.BusinessDaysInTransit, 10);
    return {
      serviceCode: need<string>(r.Service?.Code, "Service.Code"),
      total: need(money(r.TotalCharges), "TotalCharges"),
      negotiatedTotal: money(r.NegotiatedRateCharges?.TotalCharge),
      businessDaysInTransit: Number.isFinite(days) ? days : undefined,
    };
  });
}

export function parseShipment(json: any): Shipment {
  const results = json?.ShipmentResponse?.ShipmentResults;
  // A shipment may exist at UPS even if we cannot read the reply.
  const shipmentId = need<string>(
    results?.ShipmentIdentificationNumber,
    "ShipmentIdentificationNumber",
    true,
  );
  const packages = list(results.PackageResults).map((p) => ({
    trackingNumber: need<string>(p.TrackingNumber, "TrackingNumber", true),
    label: p.ShippingLabel?.GraphicImage
      ? {
          format: p.ShippingLabel.ImageFormat?.Code,
          base64: p.ShippingLabel.GraphicImage,
        }
      : undefined,
  }));
  need(packages.length || undefined, "PackageResults", true);

  const form = results.Form?.Image;
  return {
    shipmentId,
    packages,
    customsInvoice: form?.GraphicImage
      ? { format: form.ImageFormat?.Code, base64: form.GraphicImage }
      : undefined,
    charges:
      money(results.NegotiatedRateCharges?.TotalCharge) ??
      money(results.ShipmentCharges?.TotalCharges),
  };
}

export function parseVoid(json: any): VoidResult {
  const status = json?.VoidShipmentResponse?.SummaryResult?.Status;
  return {
    voided: need<string>(status?.Code, "SummaryResult.Status.Code", true) === "1",
    description: status.Description,
  };
}

function candidate(key: any): Address {
  return {
    lines: list(key.AddressLine),
    city: key.PoliticalDivision2,
    stateCode: key.PoliticalDivision1,
    postalCode: key.PostcodeExtendedLow
      ? `${key.PostcodePrimaryLow}-${key.PostcodeExtendedLow}`
      : key.PostcodePrimaryLow,
    countryCode: key.CountryCode,
  };
}

const CLASSIFICATIONS = {
  "0": "unknown",
  "1": "commercial",
  "2": "residential",
} as const;

export function parseAddress(json: any): AddressValidation {
  const reply = need<any>(json?.XAVResponse, "XAVResponse");
  // The indicators are empty strings, so test for presence.
  let status: AddressValidation["status"];
  if (reply.ValidAddressIndicator !== undefined) status = "valid";
  else if (reply.AmbiguousAddressIndicator !== undefined) status = "ambiguous";
  else if (reply.NoCandidatesIndicator !== undefined) status = "invalid";
  else throw new ShippingError("invalid_response", "UPS reply has no verdict");

  const candidates = list(reply.Candidate);
  const code = (
    reply.AddressClassification ?? candidates[0]?.AddressClassification
  )?.Code as keyof typeof CLASSIFICATIONS;

  return {
    status,
    classification: CLASSIFICATIONS[code],
    candidates: candidates.map((c) => candidate(c.AddressKeyFormat ?? {})),
  };
}

const isoDate = (d?: string) =>
  d && /^\d{8}$/.test(d)
    ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`
    : undefined;

const isoTime = (t?: string) =>
  t && /^\d{6}$/.test(t)
    ? `${t.slice(0, 2)}:${t.slice(2, 4)}:${t.slice(4)}`
    : undefined;

export function parseTracking(json: any, trackingNumber: string): Tracking {
  const shipment = list(json?.trackResponse?.shipment)[0];
  const pkg = list(shipment?.package)[0];
  if (!pkg) {
    throw new ShippingError("not_found", "UPS has no record of this package");
  }

  const activity = list(pkg.activity);
  const current = pkg.currentStatus ?? activity[0]?.status;
  const dates = list(pkg.deliveryDate);
  const actual = dates.find((d) => d.type === "DEL");

  return {
    trackingNumber: pkg.trackingNumber ?? trackingNumber,
    status: need<string>(current?.description, "status").trim(),
    delivered: Boolean(actual) || current.type === "D",
    deliveryDate: isoDate((actual ?? dates[0])?.date),
    events: activity.map((a) => ({
      date: isoDate(a.date),
      time: isoTime(a.time),
      description: (a.status?.description ?? "").trim(),
      city: a.location?.address?.city,
      countryCode: a.location?.address?.countryCode,
    })),
  };
}
