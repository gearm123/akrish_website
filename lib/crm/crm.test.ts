import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as postOrder } from "@/app/api/orders/route";
import { kits } from "@/data/kits";
import { buildOrder } from "../order";
import { toReferrer } from "../referral";
import { termsVersion } from "../terms";
import { createHttpCrm } from "./http";
import { createMockCrm } from "./mock";
import { parse, ValidationError } from "./schema";
import { catalogKitSchema, checkoutSchema, customerSchema, deliverySchema, orderSchema, uploadRequestSchema, type Checkout } from "./types";

const kit = kits.find((k) => k.price !== undefined && k.materialIds.length > 0)!;
const photo = (angle: "front" | "rear") => ({ uploadId: `u-${angle}`, angle, fileName: `${angle}.jpg`, contentType: "image/jpeg" as const, size: 1000 });
const checkout: Checkout = {
  idempotencyKey: "0123456789abcdef0123456789abcdef",
  language: "en",
  customer: { name: "Test Person", phone: "050-123-4567", email: "test@example.com" },
  items: [{ slug: kit.slug, designCode: kit.designCode, catalogId: kit.catalogId, color: kit.variants[0].color, coverage: kit.variants[0].coverage, material: "white", finish: "gloss", quantity: 2 }],
  delivery: { method: "pickup" },
  paymentMethod: "bit",
  photos: [photo("front"), photo("rear")],
  termsAccepted: true,
  termsVersion: termsVersion(),
};

const issues = (run: () => unknown) => {
  try {
    run();
  } catch (error) {
    return (error as ValidationError).issues.map((i) => i.path);
  }
  return [];
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("validation", () => {
  it("accepts a good checkout and drops unknown keys", () => {
    expect(parse(checkoutSchema, { ...checkout, price: 1 })).toEqual(checkout);
    expect(() => kits.map((k) => parse(catalogKitSchema, k))).not.toThrow();
  });

  it("reports every bad contact field", () => {
    expect(issues(() => parse(customerSchema, { name: "a", phone: "12", email: "no" }))).toEqual(["name", "phone", "email"]);
  });

  it("asks for an address only when something travels", () => {
    expect(issues(() => parse(deliverySchema, { method: "shipping" }))).toEqual(["address"]);
    expect(issues(() => parse(deliverySchema, { method: "home-install" }))).toEqual(["address"]);
    expect(issues(() => parse(deliverySchema, { method: "shop-install" }))).toEqual([]);
  });

  it("needs two photos from different angles, at most six, and accepted terms", () => {
    const bad = (change: object) => issues(() => parse(checkoutSchema, { ...checkout, ...change }));
    expect(bad({ photos: [photo("front")] })).toEqual(["photos"]);
    expect(bad({ photos: [photo("front"), photo("front")] })).toEqual(["photos.angle"]);
    expect(bad({ photos: Array(7).fill(photo("front")) })).toEqual(["photos"]);
    expect(bad({ termsAccepted: false, items: [] })).toEqual(["termsAccepted", "items"]);
  });

  it("limits uploads to reasonably sized images, and referral codes to safe text", () => {
    expect(issues(() => parse(uploadRequestSchema, { fileName: "a.pdf", contentType: "application/pdf", size: 1e9 }))).toEqual(["contentType", "size"]);
    expect(toReferrer("DANA-10")).toEqual({ code: "DANA-10" });
    expect(toReferrer("<script>")).toBeUndefined();
  });
});

describe("mock CRM", () => {
  const crm = createMockCrm({ delayMs: 0 });

  it("takes a full snapshot order and returns the same id for the same key", async () => {
    const order = await buildOrder(checkout);
    expect(parse(orderSchema, order)).toEqual(order);
    expect(order.items[0]).toMatchObject({ designCode: kit.designCode, catalogId: 1, kitName: kit.name.en, quantity: 2, material: { id: "white", name: "White" } });
    expect(order.items[0].price).toMatchObject({ basePrice: kit.price, total: kit.price! * 2 });
    expect(order.items[0].vehicle?.model).toBeTruthy();
    expect(order.price.subtotal).toBe(kit.price! * 2);

    const [first, again] = [await crm.createOrder(order), await crm.createOrder(order)];
    expect(again.orderId).toBe(first.orderId);
    expect(await crm.getOrderStatus(first.orderId)).toEqual(first);
    await expect(crm.getOrderStatus("nope")).rejects.toMatchObject({ code: "not-found" });
  });

  it("saves the accepted terms version, and refuses an outdated one", async () => {
    expect((await buildOrder(checkout)).termsVersion).toBe(termsVersion());
    await expect(buildOrder({ ...checkout, termsVersion: "old" })).rejects.toMatchObject({ code: "conflict" });
  });

  it("refuses to order something the catalog does not offer", async () => {
    await expect(buildOrder({ ...checkout, items: [{ ...checkout.items[0], material: "gold" }] })).rejects.toMatchObject({ code: "conflict" });
  });
});

describe("HTTP CRM", () => {
  const status = { orderId: "A-1", status: "new", dueDate: "2027-01-05", daysLeft: 3, updatedAt: "2027-01-01T10:00:00Z" };
  const respond = (body: unknown, code = 200) => vi.fn<typeof fetch>(async () => new Response(typeof body === "string" ? body : JSON.stringify(body), { status: code }));
  const client = (fetch: typeof globalThis.fetch, extra = {}) => createHttpCrm({ url: "https://crm.test/", key: "secret", fetch, ...extra });

  it("sends the key and the idempotency key, and passes the CRM's dates through", async () => {
    const fetch = respond(status);
    const order = await buildOrder(checkout);
    expect(await client(fetch).createOrder(order)).toEqual(status);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("https://crm.test/v1/orders");
    expect(init?.method).toBe("POST");
    expect(init?.headers).toMatchObject({ Authorization: "Bearer secret", "Idempotency-Key": checkout.idempotencyKey });
    expect(JSON.parse(init?.body as string)).toEqual(order);
  });

  it("calls the documented address for each method", async () => {
    const fetch = respond({ slots: [], kits: [] });
    const crm = client(fetch);
    await crm.getCatalog();
    await crm.getInstallationSlots("shop-install");
    await crm.subscribeNewsletter({ email: "a@example.com", language: "he" });
    await crm.getOrderStatus("A-1").catch(() => {});
    expect(fetch.mock.calls.map(([url, init]) => `${init?.method} ${url}`)).toEqual([
      "GET https://crm.test/v1/catalog",
      "GET https://crm.test/v1/installation-slots?method=shop-install",
      "POST https://crm.test/v1/newsletter-subscriptions",
      "GET https://crm.test/v1/orders/A-1/status",
    ]);
  });

  it.each([
    [401, "auth"],
    [404, "not-found"],
    [409, "conflict"],
    [422, "invalid"],
    [429, "rate-limited"],
    [500, "unavailable"],
  ])("turns %i into a clear %s error", async (code, expected) => {
    const failing = client(respond({ error: { message: "why it failed" } }, code)).getOrderStatus("A-1");
    await expect(failing).rejects.toMatchObject({ code: expected, status: code, message: expect.stringContaining("why it failed") });
  });

  it("reports wrong shapes, non-JSON, timeouts, network faults and missing settings", async () => {
    await expect(client(respond({ orderId: "A-1" })).getOrderStatus("A-1")).rejects.toMatchObject({ code: "bad-response" });
    await expect(client(respond("<html>")).getOrderStatus("A-1")).rejects.toMatchObject({ code: "bad-response" });
    const hang: typeof fetch = (_url, init) => new Promise((_, reject) => init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason)));
    await expect(client(hang, { timeoutMs: 20 }).getCatalog()).rejects.toMatchObject({ code: "timeout" });
    await expect(client(async () => Promise.reject(new Error("refused"))).getCatalog()).rejects.toMatchObject({ code: "network" });
    await expect(createHttpCrm({ fetch: respond({}) }).getCatalog()).rejects.toMatchObject({ code: "config" });
    await expect(createHttpCrm({ url: "http://crm.test", key: "k", fetch: respond({}) }).getCatalog()).rejects.toMatchObject({ code: "config" });
  });
});

describe("/api/orders", () => {
  const request = (body: unknown, headers: Record<string, string> = {}) =>
    new Request("https://shop.test/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", host: "shop.test", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });

  it("places a test order in mock mode", async () => {
    const response = await postOrder(request(checkout));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ test: true, orderId: expect.stringMatching(/^TEST-/) });
  });

  it("refuses bad input and other sites", async () => {
    expect((await postOrder(request({ ...checkout, photos: [] }))).status).toBe(400);
    expect((await postOrder(request("{"))).status).toBe(400);
    expect((await postOrder(request(checkout, { "Content-Type": "text/plain" }))).status).toBe(415);
    expect((await postOrder(request(checkout, { origin: "https://evil.test" }))).status).toBe(403);
    expect((await postOrder(request({ ...checkout, notes: "x".repeat(40_000) }))).status).toBe(413);
  });

  it("takes no order on a live site without a CRM", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_LIVE", "true");
    vi.resetModules();
    const { POST } = await import("@/app/api/orders/route");
    const response = await POST(request(checkout));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: { code: "ordering-closed" } });
  });

  it("hides CRM faults from the browser", async () => {
    vi.stubEnv("CRM_MODE", "http");
    vi.stubEnv("CRM_API_URL", "https://crm.test");
    vi.stubEnv("CRM_API_KEY", "secret");
    vi.stubGlobal("fetch", async () => new Response("secret internals", { status: 500 }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await postOrder(request(checkout));
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain("secret");
  });
});
