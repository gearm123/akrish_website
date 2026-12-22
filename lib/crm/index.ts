/** Which CRM the site talks to: CRM_MODE=mock (default) or http. */
import "server-only";
import { siteLive } from "../seo";
import { CrmError, type CrmClient } from "./client";
import { createHttpCrm } from "./http";
import { createMockCrm } from "./mock";

export function crmMode(): "mock" | "http" {
  const mode = process.env.CRM_MODE || "mock";
  if (mode !== "mock" && mode !== "http") throw new CrmError("config", `CRM_MODE must be "mock" or "http", not "${mode}".`);
  return mode;
}

/** A live site on the mock would take orders and lose them, so it takes none. */
export const writesClosed = () => siteLive && crmMode() === "mock";

export function getCrm(): CrmClient {
  if (crmMode() === "http") return createHttpCrm({ url: process.env.CRM_API_URL, key: process.env.CRM_API_KEY });
  const delay = process.env.CRM_MOCK_DELAY_MS;
  return createMockCrm(delay ? { delayMs: Number(delay) } : undefined);
}
