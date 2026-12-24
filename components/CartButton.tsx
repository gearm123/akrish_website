"use client";

import { useEffect, useRef, useState } from "react";
import { countItems } from "@/lib/cart";
import { openEvent, useCart } from "@/lib/cart-store";
import { fill } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { CartContents, CheckoutLinks, type CartLabels } from "./CartContents";

export function CartButton({ lang, labels, name, closeLabel }: { lang: Lang; labels: CartLabels; name: string; closeLabel: string }) {
  // A modal <dialog> traps focus, closes on Escape and gives focus back afterwards.
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const count = countItems(useCart() ?? []);

  function show() {
    if (dialog.current?.open) return;
    dialog.current?.showModal();
    setOpen(true);
  }
  const close = () => dialog.current?.close();

  useEffect(() => {
    window.addEventListener(openEvent, show);
    return () => window.removeEventListener(openEvent, show);
  }, []);

  return (
    <>
      <button type="button" aria-haspopup="dialog" aria-label={count ? fill(labels.withCount, { name, count: String(count) }) : name} className="relative cursor-pointer p-2" onClick={show}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <path d="M5 8h14v13H5zM9 8V6a3 3 0 0 1 6 0v2" />
        </svg>
        {count > 0 && (
          <span aria-hidden="true" className="absolute end-0 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-xs lg:text-[0.6875rem] font-bold text-[#111]">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="cart-drawer-title"
        onClose={() => setOpen(false)}
        // A click on the backdrop lands on the dialog itself.
        onClick={(e) => e.target === e.currentTarget && close()}
        className="light fixed inset-y-0 start-auto end-0 m-0 h-dvh max-h-none w-[min(26rem,100vw)] max-w-none overflow-y-auto p-0"
      >
        <div className="min-h-full px-4 pb-6">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-ink py-3">
            <h2 id="cart-drawer-title" className="text-xl">{labels.title}</h2>
            <button type="button" autoFocus aria-label={closeLabel} className="cursor-pointer p-2 text-xl" onClick={close}>
              <span aria-hidden="true">✕</span>
            </button>
          </div>
          {open && (
            <CartContents lang={lang} labels={labels} onNavigate={close}>
              {() => <CheckoutLinks lang={lang} labels={labels} onNavigate={close} viewCart />}
            </CartContents>
          )}
        </div>
      </dialog>
    </>
  );
}
