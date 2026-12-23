"use client";

import { useState } from "react";
import type { DeliveryMethod } from "@/lib/crm/types";
import { CartContents, type CartLabels } from "./CartContents";
import { CheckoutForm, type CheckoutFormProps } from "./CheckoutForm";
import { OrderTotals } from "./OrderTotals";

type Props = Omit<CheckoutFormProps, "items" | "details" | "cartLabels" | "method" | "onMethod"> & { cartLabels: CartLabels };

export function CheckoutSummary({ lang, cartLabels, ...form }: Props) {
  // Held here because the summary shows what the chosen method leaves out of the total.
  const [method, setMethod] = useState<DeliveryMethod>("pickup");
  return (
    <CartContents
      lang={lang}
      labels={cartLabels}
      editable={false}
      split
      renderTotals={(sum) => <OrderTotals lang={lang} labels={form.labels} method={method} subtotal={sum.subtotal} priced={sum.priced} />}
    >
      {(items, details) => <CheckoutForm {...form} lang={lang} cartLabels={cartLabels} items={items} details={details} method={method} onMethod={setMethod} />}
    </CartContents>
  );
}
