import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { demoRenders } from "@/data/demo-renders";
import { pictureWith } from "./demo-pictures";
import { kits } from "@/data/kits";
import { quoteCart } from "./cart-quote";
import { parse } from "./crm/schema";
import { checkoutSchema, orderSchema } from "./crm/types";
import { buildOrder } from "./order";
import { termsVersion } from "./terms";

const rzr = kits.find((kit) => kit.designCode === "SAMPLE-041")!;
const doors = kits.find((kit) => kit.catalogId === 16)!;
const chosen = { material: "white", finish: "gloss", quantity: 1 };
const set = { ...chosen, slug: rzr.slug, designCode: rzr.designCode, catalogId: 6, color: "white-red" };
const addOn = { ...chosen, slug: doors.slug, designCode: doors.designCode, catalogId: 16 };
const photo = (angle: "front" | "rear") => ({ uploadId: angle, angle, fileName: "a.jpg", contentType: "image/jpeg" as const, size: 1 });

describe("the RZR's doors", () => {
  it("has both pictures of every colour", () => {
    for (const { image } of rzr.variants) {
      for (const src of [image, pictureWith(demoRenders[rzr.designCode].doorsAddOn, image, [16])]) expect(existsSync(`public${src}`), src).toBe(true);
    }
  });

  it.each([
    ["without", [set], "/images/demo/SAMPLE-041_white-red_full.webp", 999],
    ["with", [set, addOn], "/images/demo/SAMPLE-041_white-red_doors_full.webp", 1499],
  ])("orders %s doors at its price and picture", async (_, items, src, total) => {
    const [line] = await quoteCart(items, "en");
    expect(line.image.src).toBe(src);
    const checkout = parse(checkoutSchema, {
      idempotencyKey: "0123456789abcdef", language: "en", items, delivery: { method: "pickup" }, paymentMethod: "card",
      customer: { name: "Test Person", phone: "050-123-4567", email: "t@example.com" },
      photos: [photo("front"), photo("rear")], termsAccepted: true, termsVersion: termsVersion(),
    });
    const order = parse(orderSchema, await buildOrder(checkout));
    expect(order.items[0].image).toBe(src);
    expect(order.price.subtotal).toBe(total);
  });
});
