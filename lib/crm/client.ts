/** The only door to the CRM. */
import type {
  CartChoice,
  CatalogKit,
  DesignRequest,
  InstallationSlot,
  InstallMethod,
  NewsletterSignup,
  Order,
  OrderStatus,
  PriceQuote,
  UploadRequest,
  UploadTarget,
} from "./types";

export type CrmErrorCode = "config" | "timeout" | "network" | "auth" | "not-found" | "conflict" | "invalid" | "rate-limited" | "unavailable" | "bad-response";

export class CrmError extends Error {
  constructor(
    readonly code: CrmErrorCode,
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "CrmError";
  }
}

export interface CrmClient {
  getCatalog(): Promise<CatalogKit[]>;
  /** Items the CRM does not sell are left out of the lines. */
  getPriceQuote(items: CartChoice[]): Promise<PriceQuote>;
  /** Sending the same `idempotencyKey` again returns the first order. */
  createOrder(order: Order): Promise<OrderStatus>;
  getPhotoUploadUrl(file: UploadRequest): Promise<UploadTarget>;
  getOrderStatus(orderId: string): Promise<OrderStatus>;
  createDesignRequest(request: DesignRequest): Promise<{ requestId: string }>;
  getInstallationSlots(method: InstallMethod): Promise<InstallationSlot[]>;
  subscribeNewsletter(signup: NewsletterSignup): Promise<void>;
}
