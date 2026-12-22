/** Stands in for the CRM: today's catalog, sample answers, nothing stored or sent. */
import { createHash, randomUUID } from "node:crypto";
import { kits } from "@/data/kits";
import { itemKey } from "../cart";
import { CrmError, type CrmClient } from "./client";
import type { CartChoice, InstallationSlot, OrderStatus, PriceQuote } from "./types";

const testId = (prefix: string, from: string) => `${prefix}-${createHash("sha256").update(from).digest("hex").slice(0, 10).toUpperCase()}`;

/** Fixed sample values. A real CRM works these out; the site never does. */
const sampleStatus = (orderId: string): OrderStatus => ({
  orderId,
  status: "new",
  dueDate: "2030-01-06",
  daysLeft: 4,
  updatedAt: "2030-01-01T09:00:00Z",
});

export function createMockCrm({ delayMs = 400 } = {}): CrmClient {
  const wait = () => new Promise<void>((resolve) => setTimeout(resolve, delayMs));

  return {
    // No delay here: the build asks for the catalog on every page.
    async getCatalog() {
      return kits;
    },
    async getPriceQuote(items: CartChoice[]) {
      await wait();
      const lines: PriceQuote["lines"] = items.flatMap((item) => {
        const kit = kits.find((k) => k.slug === item.slug && k.designCode === item.designCode);
        if (!kit) return [];
        const price =
          kit.price === undefined
            ? undefined
            : { basePrice: kit.price, materialExtra: 0, finishExtra: 0, unitPrice: kit.price, total: kit.price * item.quantity };
        return [{ key: itemKey(item), slug: item.slug, quantity: item.quantity, price }];
      });
      return {
        currency: "ILS",
        lines,
        subtotal: lines.reduce((sum, line) => sum + (line.price?.total ?? 0), 0),
        unpricedCount: lines.reduce((sum, line) => sum + (line.price ? 0 : line.quantity), 0),
      };
    },
    async createOrder(order) {
      await wait();
      // Derived from the key, so a repeat gets the same order even on another server.
      return sampleStatus(testId("TEST", order.idempotencyKey));
    },
    async getPhotoUploadUrl() {
      await wait();
      return { uploadId: `test-upload-${randomUUID()}`, headers: {}, expiresAt: "2030-01-01T00:00:00Z" };
    },
    async getOrderStatus(orderId) {
      await wait();
      if (!orderId.startsWith("TEST-")) throw new CrmError("not-found", `No order ${orderId}`, 404);
      return sampleStatus(orderId);
    },
    async createDesignRequest(request) {
      await wait();
      return { requestId: testId("TEST-DESIGN", JSON.stringify(request)) };
    },
    async getInstallationSlots(method) {
      await wait();
      const slots: InstallationSlot[] = ["2030-01-06", "2030-01-07", "2030-01-08"].map((day) => ({
        id: `test-${method}-${day}`,
        method,
        start: `${day}T09:00:00+02:00`,
        end: `${day}T12:00:00+02:00`,
      }));
      return slots;
    },
    async subscribeNewsletter() {
      await wait();
    },
  };
}
