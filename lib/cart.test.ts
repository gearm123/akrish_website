import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { kits } from "@/data/kits";
import { addItem, countItems, itemKey, maxQuantity, removeItem, setQuantity, toItems, totals, type CartItem } from "./cart";
import { cartMessage, whatsappHref } from "./cart-message";
import { quoteCart } from "./cart-quote";

const kit = kits.find((k) => k.price !== undefined && k.materialIds.length > 0)!;
const item: CartItem = { slug: kit.slug, designCode: kit.designCode, color: kit.colorGroup, material: "white", finish: "gloss", quantity: 1 };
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
    expect(en.href).toBe(`/en/kits/${kit.slug}`);
    expect(en.options.map((o) => o.value)).toContain("Gloss");
  });

  it("leaves out what the catalog does not offer", async () => {
    const bad = [{ ...item, slug: "no-such-kit" }, { ...item, material: "gold" }, { ...item, finish: undefined }, { ...item, designCode: "OTHER" }];
    expect(await quoteCart(bad, "he")).toEqual([]);
  });

  it("writes the cart into the WhatsApp message", async () => {
    const items = [{ ...item, quantity: 2 }];
    const details = Object.fromEntries((await quoteCart(items, "en")).map((line) => [line.key, line]));
    const text = cartMessage(items, details, "en");
    expect(text).toContain(`${kit.name.en} × 2`);
    expect(text).toContain(kit.designCode);
    expect(text).toContain((kit.price! * 2).toLocaleString("en-US"));
    expect(new URL(whatsappHref("972500000000", text)).searchParams.get("text")).toBe(text);
  });

  it("keeps the cart pages out of the sitemap", async () => {
    expect((await sitemap()).filter((entry) => /\/(cart|checkout)$/.test(entry.url))).toEqual([]);
  });
});
