"use client";

import type { Lang } from "@/lib/types";
import { CartContents, CheckoutLinks, type CartLabels } from "./CartContents";

export function CartPage({ lang, labels }: { lang: Lang; labels: CartLabels }) {
  return (
    <CartContents lang={lang} labels={labels}>
      {() => <CheckoutLinks lang={lang} labels={labels} />}
    </CartContents>
  );
}
