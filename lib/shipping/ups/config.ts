import "server-only";
import { ShippingError } from "../errors";

const BASE_URLS = {
  sandbox: "https://wwwcie.ups.com",
  production: "https://onlinetools.ups.com",
} as const;

export type UpsConfig = {
  clientId: string;
  clientSecret: string;
  accountNumber: string;
  baseUrl: string;
};

export type Env = Record<string, string | undefined>;

export function isUpsEnabled(env: Env): boolean {
  return env.UPS_ENABLED === "true";
}

export function readUpsConfig(env: Env): UpsConfig {
  const required = (name: string) => {
    const value = env[name]?.trim();
    if (!value) throw new ShippingError("config", `${name} is not set`);
    return value;
  };

  const target = env.UPS_ENV?.trim() || "sandbox";
  if (target !== "sandbox" && target !== "production") {
    throw new ShippingError("config", "UPS_ENV must be sandbox or production");
  }

  return {
    clientId: required("UPS_CLIENT_ID"),
    clientSecret: required("UPS_CLIENT_SECRET"),
    accountNumber: required("UPS_ACCOUNT_NUMBER"),
    baseUrl: BASE_URLS[target],
  };
}
