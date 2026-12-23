import type { Dictionary } from "@/dictionaries/he";
import { isInstall, type DeliveryMethod } from "@/lib/crm/types";
import { formatPrice } from "@/lib/price";
import type { Lang } from "@/lib/types";

type Props = { lang: Lang; labels: Dictionary["checkout"]; method: DeliveryMethod; subtotal: number; priced: number };

/** Shipping and installation have no price rules yet, so they are arranged and left out of the total. */
export function OrderTotals({ lang, labels, method, subtotal, priced }: Props) {
  const extra = method === "shipping" ? labels.shippingLine : isInstall(method) ? labels.installLine : undefined;
  return (
    <>
      {extra && (
        <p className="mb-1 flex justify-between gap-4">
          <span>{extra}</span>
          <span>{labels.toBeArranged}</span>
        </p>
      )}
      {priced > 0 && (
        <p className="flex justify-between gap-4 text-lg font-bold">
          <span>{extra ? labels.totalBefore : labels.total}</span>
          <span>{formatPrice(subtotal, lang)}</span>
        </p>
      )}
    </>
  );
}
