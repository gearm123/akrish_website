import { post } from "@/lib/api";
import { quoteCart } from "@/lib/cart-quote";
import { object, oneOf } from "@/lib/crm/schema";
import { cartChoicesSchema } from "@/lib/crm/types";

export const POST = post(object({ items: cartChoicesSchema, language: oneOf(["he", "en"]) }), async ({ items, language }) => ({
  lines: await quoteCart(items, language),
}));
