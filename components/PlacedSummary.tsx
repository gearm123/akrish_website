"use client";

/** What was just ordered, kept in this tab only: no personal details, and nothing in the address. */
import { useSyncExternalStore } from "react";
import type { Dictionary } from "@/dictionaries/he";
import type { CartDetails } from "@/lib/cart-quote";
import { atBusiness, type DeliveryMethod, type PaymentMethod } from "@/lib/crm/types";
import { tr } from "@/lib/i18n";
import type { Lang, Localized } from "@/lib/types";
import { LineInfo, type CartLabels } from "./CartContents";
import { OrderTotals } from "./OrderTotals";

type Placed = { orderId: string; method: DeliveryMethod; payment: PaymentMethod; lines: (CartDetails & { quantity: number })[] };

const storageKey = "akrish-summary";

export function savePlaced(order: Placed) {
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(order));
  } catch {}
}

const read = () => {
  try {
    return window.sessionStorage.getItem(storageKey);
  } catch {
    return null;
  }
};
const never = () => () => {};

type Props = { orderId: string; lang: Lang; labels: Dictionary["checkout"]; cartLabels: CartLabels; addressLine: Localized };

export function PlacedSummary({ orderId, lang, labels, cartLabels, addressLine }: Props) {
  const raw = useSyncExternalStore(never, read, () => null);
  const order: Placed | undefined = raw ? JSON.parse(raw) : undefined;
  if (order?.orderId !== orderId) return null;
  const priced = order.lines.filter((line) => line.price !== undefined);
  const subtotal = priced.reduce((sum, line) => sum + line.price! * line.quantity, 0);
  return (
    <section className="mt-8">
      <h2 className="text-2xl">{cartLabels.summary}</h2>
      <ul className="mt-2 divide-y divide-line border-b border-line">
        {order.lines.map((line) => (
          <li key={line.key} className="flex gap-3 py-4">
            <LineInfo line={line} quantity={line.quantity} lang={lang} onRequest={cartLabels.onRequest}>
              <p className="mt-1 text-sm">{cartLabels.quantity}: {line.quantity}</p>
            </LineInfo>
          </li>
        ))}
      </ul>
      <div className="py-4">
        <OrderTotals lang={lang} labels={labels} method={order.method} subtotal={subtotal} priced={priced.length} />
        {priced.length > 0 && <p className="text-sm text-muted">{cartLabels.vat}</p>}
        <p className="mt-1 text-sm text-muted">{cartLabels.materialNote}</p>
        {priced.length < order.lines.length && <p className="mt-1 text-sm text-muted">{cartLabels.unpricedNote}</p>}
      </div>
      <dl className="space-y-2">
        {[
          { label: labels.delivery, value: labels.methods[order.method] },
          ...(atBusiness(order.method) ? [{ label: labels.address, value: tr(addressLine, lang) }] : []),
          { label: labels.payment, value: labels.paymentMethods[order.payment] },
        ].map((row) => (
          <div key={row.label} className="flex flex-wrap gap-x-2">
            <dt className="text-muted">{row.label}:</dt>
            <dd className="font-bold">{row.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-sm font-bold">{labels.paymentTest}</p>
    </section>
  );
}
