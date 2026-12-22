import { answer } from "@/lib/api";
import { getCrm } from "@/lib/crm";
import { parse } from "@/lib/crm/schema";
import { orderIdSchema } from "@/lib/crm/types";

export async function GET(_request: Request, { params }: RouteContext<"/api/orders/[id]">) {
  const { id } = await params;
  return answer(async () => getCrm().getOrderStatus(parse(orderIdSchema, id)));
}
