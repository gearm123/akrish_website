import { post } from "@/lib/api";
import { crmMode, getCrm } from "@/lib/crm";
import { checkoutSchema } from "@/lib/crm/types";
import { buildOrder } from "@/lib/order";

export const POST = post(
  checkoutSchema,
  async (checkout) => ({ ...(await getCrm().createOrder(await buildOrder(checkout))), test: crmMode() === "mock" }),
  { writes: true },
);
