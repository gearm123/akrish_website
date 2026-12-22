"use client";

import { cartMessage, whatsappHref } from "@/lib/cart-message";
import type { Lang } from "@/lib/types";
import { CartContents, type CartLabels } from "./CartContents";

export function CheckoutSummary({ lang, labels, whatsapp, newTab }: { lang: Lang; labels: CartLabels; whatsapp: string; newTab: string }) {
  return (
    <CartContents lang={lang} labels={labels} editable={false}>
      {(items, details) => (
        <>
          <p className="notch bg-panel p-5 font-bold">{labels.soon}</p>
          <a href={whatsappHref(whatsapp, cartMessage(items, details, lang))} target="_blank" rel="noopener noreferrer" className="label-caps mt-4 grid min-h-14 place-items-center rounded-[3px] bg-[#ffe600] px-4 text-center text-sm text-[#111]">
            <span>{labels.whatsapp} <span className="sr-only">({newTab})</span></span>
          </a>
        </>
      )}
    </CartContents>
  );
}
