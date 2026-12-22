// Carrier-neutral shipping contract. Add a carrier by implementing ShippingProvider.

export type Address = {
  lines: string[];
  city: string;
  stateCode?: string;
  postalCode?: string;
  countryCode: string; // ISO 3166-1 alpha-2
  residential?: boolean;
};

export type Party = {
  name: string;
  attentionName?: string;
  phone?: string;
  email?: string;
  taxId?: string;
  address: Address;
};

export type Parcel = {
  weightKg: number;
  dimensionsCm?: { length: number; width: number; height: number };
  description?: string;
};

export type Money = { amount: number; currency: string };

export type RateRequest = {
  from: Party;
  to: Party;
  parcels: Parcel[];
  /** Omit to get every service the carrier offers for the route. */
  serviceCode?: string;
  /** Goods value. Some routes require it (UPS: US to Canada or Puerto Rico). */
  goodsValue?: Money;
};

export type Rate = {
  serviceCode: string;
  total: Money;
  /** Account-specific price, when the carrier returns one. */
  negotiatedTotal?: Money;
  businessDaysInTransit?: number;
};

export type AddressValidation = {
  status: "valid" | "ambiguous" | "invalid";
  classification?: "commercial" | "residential" | "unknown";
  candidates: Address[];
};

export type CustomsLine = {
  description: string;
  quantity: number;
  unitCode: string; // carrier unit-of-measure code, e.g. "PCS"
  unitValue: number;
  hsCode?: string;
  originCountryCode: string;
};

export type CustomsInvoice = {
  invoiceNumber: string;
  invoiceDate: string; // YYYY-MM-DD
  reasonForExport: string; // e.g. "SALE"
  currency: string;
  lines: CustomsLine[];
  termsOfShipment?: string; // Incoterm, e.g. "DAP"
  purchaseOrderNumber?: string;
  declaration?: string;
  comments?: string;
  freightCharges?: number;
  /** Defaults to the recipient. */
  soldTo?: Party;
};

export type ShipmentRequest = {
  from: Party;
  to: Party;
  parcels: Parcel[];
  serviceCode: string;
  /** Description of the goods, required by carriers for most cross-border shipments. */
  description?: string;
  labelFormat?: "GIF" | "ZPL" | "EPL" | "SPL";
  customs?: CustomsInvoice;
  goodsValue?: Money;
  /** Who pays duties and taxes. Defaults to the recipient. */
  dutiesPaidBy?: "shipper" | "recipient";
  reference?: string;
};

export type ShippingDocument = { format: string; base64: string };

export type Shipment = {
  shipmentId: string;
  packages: { trackingNumber: string; label?: ShippingDocument }[];
  customsInvoice?: ShippingDocument;
  charges?: Money;
};

export type VoidResult = {
  voided: boolean;
  description?: string;
};

export type TrackingEvent = {
  date?: string; // YYYY-MM-DD, local to the event
  time?: string; // HH:MM:SS
  description: string;
  city?: string;
  countryCode?: string;
};

export type Tracking = {
  trackingNumber: string;
  status: string;
  delivered: boolean;
  deliveryDate?: string; // actual when delivered, otherwise expected
  events: TrackingEvent[];
};

export type ShippingResult<T> =
  | { available: true; data: T }
  | { available: false; reason: "disabled" | "unsupported"; message: string };

export interface ShippingProvider {
  readonly id: string;
  getRates(request: RateRequest): Promise<ShippingResult<Rate[]>>;
  validateAddress(address: Address): Promise<ShippingResult<AddressValidation>>;
  createShipment(request: ShipmentRequest): Promise<ShippingResult<Shipment>>;
  voidShipment(shipmentId: string): Promise<ShippingResult<VoidResult>>;
  trackPackage(trackingNumber: string): Promise<ShippingResult<Tracking>>;
}
