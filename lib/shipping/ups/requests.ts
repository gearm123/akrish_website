import "server-only";
import { ShippingError } from "../errors";
import type {
  Address,
  CustomsInvoice,
  Parcel,
  Party,
  RateRequest,
  ShipmentRequest,
} from "../types";

// Request bodies. Field names follow UPS's OpenAPI files Rating.yaml,
// Shipping.yaml and AddressValidation.yaml.

const invalid = (message: string) =>
  new ShippingError("invalid_request", message);

function positive(value: number, label: string): string {
  if (!(Number.isFinite(value) && value > 0)) {
    throw invalid(`${label} must be a positive number`);
  }
  return String(Math.round(value * 100) / 100);
}

function amount(value: number, label: string): string {
  if (!(Number.isFinite(value) && value >= 0)) {
    throw invalid(`${label} must be zero or more`);
  }
  return value.toFixed(2);
}

function address(a: Address) {
  return {
    AddressLine: a.lines,
    City: a.city,
    StateProvinceCode: a.stateCode,
    PostalCode: a.postalCode,
    CountryCode: a.countryCode,
  };
}

function party(p: Party) {
  return {
    Name: p.name,
    AttentionName: p.attentionName,
    TaxIdentificationNumber: p.taxId,
    Phone: p.phone ? { Number: p.phone.replace(/\D/g, "") } : undefined,
    EMailAddress: p.email,
    Address: address(p.address),
  };
}

function recipient(p: Party) {
  const base = party(p);
  return {
    ...base,
    Address: {
      ...base.Address,
      ResidentialAddressIndicator: p.address.residential ? "" : undefined,
    },
  };
}

/** The Rating API calls the packaging field PackagingType; Shipping calls it Packaging. */
function packages(parcels: Parcel[], packagingKey: "Packaging" | "PackagingType") {
  if (parcels.length === 0) throw invalid("At least one parcel is required");

  return parcels.map((parcel) => ({
    Description: parcel.description,
    [packagingKey]: { Code: "02" }, // customer supplied package
    Dimensions: parcel.dimensionsCm && {
      UnitOfMeasurement: { Code: "CM" },
      Length: positive(parcel.dimensionsCm.length, "Parcel length"),
      Width: positive(parcel.dimensionsCm.width, "Parcel width"),
      Height: positive(parcel.dimensionsCm.height, "Parcel height"),
    },
    PackageWeight: {
      UnitOfMeasurement: { Code: "KGS" },
      Weight: positive(parcel.weightKg, "Parcel weight"),
    },
  }));
}

/** UPS accepts InvoiceLineTotal only from the US to Canada or Puerto Rico. */
function invoiceLineTotal(req: RateRequest | ShipmentRequest) {
  const applies =
    req.from.address.countryCode === "US" &&
    ["CA", "PR"].includes(req.to.address.countryCode);
  if (!applies || !req.goodsValue) return undefined;
  return {
    CurrencyCode: req.goodsValue.currency,
    MonetaryValue: String(Math.ceil(req.goodsValue.amount)),
  };
}

export function rateBody(req: RateRequest, accountNumber: string) {
  return {
    RateRequest: {
      Request: {},
      Shipment: {
        Shipper: { ...party(req.from), ShipperNumber: accountNumber },
        ShipTo: recipient(req.to),
        ShipFrom: party(req.from),
        Service: req.serviceCode ? { Code: req.serviceCode } : undefined,
        Package: packages(req.parcels, "PackagingType"),
        InvoiceLineTotal: invoiceLineTotal(req),
        ShipmentRatingOptions: { NegotiatedRatesIndicator: "" },
      },
    },
  };
}

function internationalForms(customs: CustomsInvoice, to: Party) {
  if (customs.lines.length === 0) {
    throw invalid("A customs invoice needs at least one line");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(customs.invoiceDate)) {
    throw invalid("invoiceDate must be YYYY-MM-DD");
  }
  const soldTo = party(customs.soldTo ?? to);

  return {
    FormType: ["01"], // commercial invoice
    InvoiceNumber: customs.invoiceNumber,
    InvoiceDate: customs.invoiceDate.replaceAll("-", ""),
    PurchaseOrderNumber: customs.purchaseOrderNumber,
    TermsOfShipment: customs.termsOfShipment,
    ReasonForExport: customs.reasonForExport,
    DeclarationStatement: customs.declaration,
    Comments: customs.comments,
    CurrencyCode: customs.currency,
    FreightCharges:
      customs.freightCharges === undefined
        ? undefined
        : { MonetaryValue: amount(customs.freightCharges, "Freight charges") },
    Contacts: {
      SoldTo: {
        ...soldTo,
        AttentionName: soldTo.AttentionName ?? soldTo.Name,
      },
    },
    Product: customs.lines.map((line) => ({
      // Up to three lines of 35 characters.
      Description: (line.description.match(/.{1,35}/g) ?? []).slice(0, 3),
      Unit: {
        Number: positive(line.quantity, "Customs quantity"),
        UnitOfMeasurement: { Code: line.unitCode },
        Value: amount(line.unitValue, "Customs unit value"),
      },
      CommodityCode: line.hsCode,
      OriginCountryCode: line.originCountryCode,
    })),
  };
}

export function shipmentBody(req: ShipmentRequest, accountNumber: string) {
  const billShipper = { AccountNumber: accountNumber };
  const charges = [{ Type: "01", BillShipper: billShipper }]; // transportation
  if (req.dutiesPaidBy === "shipper") {
    charges.push({ Type: "02", BillShipper: billShipper }); // duties and taxes
  }
  const format = req.labelFormat ?? "GIF";

  return {
    ShipmentRequest: {
      Request: {
        RequestOption: "nonvalidate",
        TransactionReference: req.reference
          ? { CustomerContext: req.reference }
          : undefined,
      },
      Shipment: {
        Description: req.description,
        Shipper: { ...party(req.from), ShipperNumber: accountNumber },
        ShipTo: recipient(req.to),
        ShipFrom: party(req.from),
        PaymentInformation: { ShipmentCharge: charges },
        Service: { Code: req.serviceCode },
        InvoiceLineTotal: invoiceLineTotal(req),
        ShipmentRatingOptions: { NegotiatedRatesIndicator: "" },
        ShipmentServiceOptions: req.customs && {
          InternationalForms: internationalForms(req.customs, req.to),
        },
        Package: packages(req.parcels, "Packaging"),
      },
      LabelSpecification: {
        LabelImageFormat: { Code: format },
        LabelStockSize: { Height: "6", Width: "4" },
      },
    },
  };
}

export function addressBody(a: Address) {
  return {
    XAVRequest: {
      AddressKeyFormat: {
        AddressLine: a.lines,
        PoliticalDivision2: a.city,
        PoliticalDivision1: a.stateCode,
        PostcodePrimaryLow: a.postalCode,
        CountryCode: a.countryCode,
      },
    },
  };
}
