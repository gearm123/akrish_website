// Errors carry carrier codes and messages only: never headers, bodies or credentials.

export type ShippingErrorCode =
  | "config"
  | "invalid_request"
  | "auth"
  | "rejected"
  | "not_found"
  | "rate_limited"
  | "timeout"
  | "network"
  | "server"
  | "invalid_response";

export type CarrierError = { code: string; message: string };

export class ShippingError extends Error {
  readonly code: ShippingErrorCode;
  readonly status?: number;
  readonly carrierErrors: CarrierError[];
  /**
   * True when a state-changing call may have succeeded at the carrier although
   * we got no usable answer. Check with the carrier before retrying.
   */
  readonly outcomeUnknown: boolean;

  constructor(
    code: ShippingErrorCode,
    message: string,
    details: {
      status?: number;
      carrierErrors?: CarrierError[];
      outcomeUnknown?: boolean;
    } = {},
  ) {
    super(message);
    this.name = "ShippingError";
    this.code = code;
    this.status = details.status;
    this.carrierErrors = details.carrierErrors ?? [];
    this.outcomeUnknown = details.outcomeUnknown ?? false;
  }
}
