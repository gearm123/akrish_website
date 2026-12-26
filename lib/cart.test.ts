import { getDictionary } from "./dictionary";
import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { kits } from "@/data/kits";
import { addItem, countItems, itemKey, maxQuantity, removeItem, setQuantity, toItems, totals, type CartItem } from "./cart";
import { cartMessage, whatsappHref } from "./cart-message";
import { quoteCart } from "./cart-quote";
import { parse } from "./crm/schema";
import { checkoutSchema, orderSchema } from "./crm/types";
import { buildOrder } from "./order";
import { termsVersion } from "./terms";

const kit = kits.find((k) => k.price !== undefined && k.materialIds.length > 0)!;
const item: CartItem = { slug: kit.slug, designCode: kit.designCode, catalogId: kit.catalogId, color: kit.variants[0].color, coverage: kit.variants[0].coverage, material: "white", finish: "gloss", quantity: 1 };
const matte: CartItem = { ...item, finish: "matte" };

describe("cart", () => {
  it("adds new options as new lines", () => {
    expect(addItem(addItem([], item), matte)).toEqual([item, matte]);
  });

  it("merges the same options into one line, up to the limit", () => {
    expect(addItem(addItem([], item), { ...item, quantity: 2 })).toEqual([{ ...item, quantity: 3 }]);
    expect(addItem([item], { ...item, quantity: 500 })[0].quantity).toBe(maxQuantity);
  });

  it("changes and removes only the chosen line", () => {
    const items = [item, matte];
    expect(setQuantity(items, itemKey(matte), 4).map((i) => i.quantity)).toEqual([1, 4]);
    expect(setQuantity(items, itemKey(matte), 0)[1].quantity).toBe(1);
    expect(removeItem(items, itemKey(item))).toEqual([matte]);
    expect(countItems(setQuantity(items, itemKey(matte), 4))).toBe(5);
  });

  it("leaves kits without a price out of the subtotal", () => {
    const items = [{ ...item, quantity: 2 }, { ...matte, quantity: 3 }];
    expect(totals(items, (key) => (key === itemKey(item) ? 100 : undefined))).toEqual({ subtotal: 200, priced: 2, unpriced: 3 });
    expect(totals([], () => 1)).toEqual({ subtotal: 0, priced: 0, unpriced: 0 });
  });

  it("survives damaged storage", () => {
    expect(toItems("nonsense")).toEqual([]);
    expect(toItems([null, { slug: 5 }, { ...item, quantity: "x" }])).toEqual([item]);
  });
});

describe("cart quote", () => {
  it("prices and names lines in either language, ignoring a sent price", async () => {
    const [he] = await quoteCart([{ ...item, price: 1 } as CartItem], "he");
    const [en] = await quoteCart([item], "en");
    expect(he.price).toBe(kit.price);
    expect(he.name).toBe(kit.name.he);
    expect(en.name).toBe(kit.name.en);
    // The line was stored as "red", from before the two-colour versions.
    expect(en.href).toBe(`/en/kits/${kit.slug}?color=black-red`);
    expect(en.options.map((o) => o.value)).toContain("Black-Red");
    expect(en.options.map((o) => o.value)).toContain("Gloss");
  });

  it("leaves out what the catalog does not offer", async () => {
    const bad = [{ ...item, slug: "no-such-kit" }, { ...item, material: "gold" }, { ...item, finish: undefined }, { ...item, designCode: "OTHER" }, { ...item, catalogId: 2 }];
    expect(await quoteCart(bad, "he")).toEqual([]);
  });

  it("writes the cart into the WhatsApp message", async () => {
    const items = [{ ...item, quantity: 2 }];
    const details = Object.fromEntries((await quoteCart(items, "en")).map((line) => [line.key, line]));
    const text = cartMessage(items, details, "en", { ...getDictionary("en").cart, onRequest: getDictionary("en").kit.onRequest });
    expect(text).toContain(`${kit.name.en} × 2`);
    expect(text).toContain(kit.designCode);
    expect(text).toContain((kit.price! * 2).toLocaleString("en-US"));
    expect(new URL(whatsappHref("972500000000", text)).searchParams.get("text")).toBe(text);
  });

  it("keeps the cart pages out of the sitemap", async () => {
    expect((await sitemap()).filter((entry) => /\/(cart|checkout)$/.test(entry.url))).toEqual([]);
  });
});

describe("personal texts", () => {
  const personal: CartItem = { ...item, colorChange: "red instead of blue", lettering: "DANA 7" };

  it("keeps different texts on separate lines and leaves the plain key as it was", () => {
    expect(addItem([item], personal)).toHaveLength(2);
    expect(itemKey(item).split("|")).toHaveLength(6);
    expect(toItems([{ ...personal, lettering: "  DANA 7 " }])).toEqual([personal]);
    expect(toItems([{ ...item, lettering: "x".repeat(101) }])).toEqual([item]);
  });

  it("carries the texts into the cart lines and the order", async () => {
    const [line] = await quoteCart([personal], "en");
    expect(line.price).toBe(kit.price);
    expect(line.options.map((o) => o.value)).toEqual(expect.arrayContaining(["red instead of blue", "DANA 7"]));
    const photo = (angle: "front" | "rear") => ({ uploadId: angle, angle, fileName: "a.jpg", contentType: "image/jpeg" as const, size: 1 });
    const checkout = parse(checkoutSchema, {
      idempotencyKey: "0123456789abcdef", language: "en", items: [personal], delivery: { method: "pickup" }, paymentMethod: "card",
      customer: { name: "Test Person", phone: "050-123-4567", email: "t@example.com" },
      photos: [photo("front"), photo("rear")], termsAccepted: true, termsVersion: termsVersion(),
    });
    const order = parse(orderSchema, await buildOrder(checkout));
    expect(order.items[0]).toMatchObject({ colorChange: "red instead of blue", lettering: "DANA 7" });
  });

  it("refuses a year the vehicle is not known to have", async () => {
    expect(await quoteCart([{ ...item, year: 2001 }], "en")).toEqual([]);
  });
});
