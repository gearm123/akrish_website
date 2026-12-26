import { describe, expect, it } from "vitest";
import config from "@/next.config";
import { kits } from "@/data/kits";
import { quoteCart } from "./cart-quote";
import { parse } from "./crm/schema";
import { checkoutSchema, orderSchema } from "./crm/types";
import { buildOrder } from "./order";
import { termsVersion } from "./terms";

const xrs = kits.find((kit) => kit.catalogId === 86)!;
const line = { slug: xrs.slug, material: "white", finish: "gloss", version: "XRS", quantity: 1 };
const withDoors = { ...line, designCode: "AKR-88", catalogId: 88 };

describe("door completion", () => {
  it("is one entry per set, at both real prices", () => {
    for (const [without, withId, low, high] of [[86, 88, 650, 1100], [87, 89, 650, 1100], [273, 272, 900, 1200]]) {
      expect(kits.filter((kit) => kit.catalogId === withId)).toEqual([]);
      expect(kits.find((kit) => kit.catalogId === without)?.doors?.map((o) => [o.catalogId, o.price])).toEqual([[without, low], [withId, high]]);
    }
    // The separate add-on is still sold, but not offered with these sets.
    expect(kits.find((kit) => kit.catalogId === 90)).toMatchObject({ price: 550 });
    expect(kits.find((kit) => kit.catalogId === 90)?.addsTo).toBeUndefined();
  });

  it("orders the chosen option under its own product number", async () => {
    const [plain] = await quoteCart([{ ...line, designCode: "AKR-86", catalogId: 86 }], "he");
    expect(plain.price).toBe(650);
    const photo = (angle: "front" | "rear") => ({ uploadId: angle, angle, fileName: "a.jpg", contentType: "image/jpeg" as const, size: 1 });
    const checkout = parse(checkoutSchema, {
      idempotencyKey: "0123456789abcdef", language: "en", items: [withDoors], delivery: { method: "pickup" }, paymentMethod: "card",
      customer: { name: "Test Person", phone: "050-123-4567", email: "t@example.com" },
      photos: [photo("front"), photo("rear")], termsAccepted: true, termsVersion: termsVersion(),
    });
    const order = parse(orderSchema, await buildOrder(checkout));
    expect(order.items[0]).toMatchObject({ catalogId: 88, designCode: "AKR-88", price: { unitPrice: 1100 } });
    expect(order.price.subtotal).toBe(1100);
  });

  it("refuses a code and a number that disagree", async () => {
    expect(await quoteCart([{ ...withDoors, catalogId: 86 }], "he")).toEqual([]);
  });

  it("sends the old links to the choice", async () => {
    const redirects = await config("test").redirects!();
    expect(redirects).toContainEqual({ source: "/kits/akr-88", destination: "/kits/x3-xrs-factory-match-set-86?doors=with", permanent: true });
    expect(redirects).toContainEqual({ source: "/en/kits/akr-272", destination: "/en/kits/rzr-turbo-s-factory-match-set-273?doors=with", permanent: true });
  });
});
