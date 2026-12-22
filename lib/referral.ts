/** A referral code from a link ("?ref=CODE"), remembered until the order. */
import { referrerSchema, type Referrer } from "./crm/types";
import { parse } from "./crm/schema";

const storageKey = "akrish-ref";

export function toReferrer(code: unknown): Referrer | undefined {
  try {
    return parse(referrerSchema, { code });
  } catch {
    return undefined;
  }
}

export function captureReferrer(search: string) {
  const referrer = toReferrer(new URLSearchParams(search).get("ref"));
  if (!referrer) return;
  try {
    window.localStorage.setItem(storageKey, referrer.code);
  } catch {}
}

export function readReferrer() {
  try {
    // The link may be this very page.
    return toReferrer(new URLSearchParams(window.location.search).get("ref")) ?? toReferrer(window.localStorage.getItem(storageKey));
  } catch {
    return undefined;
  }
}
