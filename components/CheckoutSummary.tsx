"use client";

import { CartContents, type CartLabels } from "./CartContents";
import { CheckoutForm, type CheckoutFormProps } from "./CheckoutForm";

type Props = Omit<CheckoutFormProps, "items" | "details" | "cartLabels"> & { cartLabels: CartLabels };

export function CheckoutSummary({ lang, cartLabels, ...form }: Props) {
  return (
    <CartContents lang={lang} labels={cartLabels} editable={false} split>
      {(items, details) => <CheckoutForm {...form} lang={lang} cartLabels={cartLabels} items={items} details={details} />}
    </CartContents>
  );
}
