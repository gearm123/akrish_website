"use client";

/** The lines, subtotal and states shared by the drawer, /cart and /checkout. */
import Image from "next/image";
import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { itemKey, maxQuantity, removeItem, setQuantity, totals, type CartItem } from "@/lib/cart";
import type { CartDetails } from "@/lib/cart-quote";
import { updateCart, useCart, useCartDetails } from "@/lib/cart-store";
import { fill, localePath } from "@/lib/i18n";
import { formatPrice } from "@/lib/price";
import type { Lang } from "@/lib/types";
import type { Dictionary } from "@/dictionaries/he";

export type CartLabels = Dictionary["cart"] & { onRequest: string };

export function QuantityInput({ value, label, labels, onChange }: { value: number; label: string; labels: Pick<CartLabels, "increase" | "decrease">; onChange: (quantity: number) => void }) {
  const step = "grid size-11 shrink-0 cursor-pointer place-items-center text-lg aria-disabled:cursor-not-allowed aria-disabled:text-muted";
  return (
    <div dir="ltr" role="group" aria-label={label} className="inline-flex items-center rounded-[3px] border border-field">
      {/* aria-disabled, so reaching a limit does not throw keyboard focus away. */}
      <button type="button" aria-label={labels.decrease} aria-disabled={value <= 1} className={step} onClick={() => value > 1 && onChange(value - 1)}>
        <span aria-hidden="true">−</span>
      </button>
      <output aria-live="polite" className="min-w-8 text-center font-bold">{value}</output>
      <button type="button" aria-label={labels.increase} aria-disabled={value >= maxQuantity} className={step} onClick={() => value < maxQuantity && onChange(value + 1)}>
        <span aria-hidden="true">+</span>
      </button>
    </div>
  );
}

type Props = {
  lang: Lang;
  labels: CartLabels;
  /** Without controls the lines are a read-only order summary. */
  editable?: boolean;
  /** Puts `children` beside the lines on wide screens, with the lines as a sticky summary. */
  split?: boolean;
  /** Closes the drawer when a link in it is followed. */
  onNavigate?: () => void;
  /** Shown under the subtotal. */
  children?: (items: CartItem[], details: Record<string, CartDetails>) => ReactNode;
};

export function CartContents({ lang, labels, editable = true, split = false, onNavigate, children }: Props) {
  const items = useCart();
  const { details, ready, failed, retry } = useCartDetails(items ?? [], lang);
  const list = useRef<HTMLDivElement>(null);

  if (!items) return <p className="py-6 text-muted">{labels.loading}</p>;
  if (items.length === 0) {
    return (
      <div ref={list} tabIndex={-1} className="py-6">
        <p>{labels.empty}</p>
        <Link href={localePath(lang, "/search")} onClick={onNavigate} className="btn mt-4">{labels.browse}</Link>
      </div>
    );
  }
  if (!ready) {
    return failed ? (
      <div role="alert" className="py-6">
        <p>{labels.failed}</p>
        <button type="button" className="btn mt-4 cursor-pointer" onClick={retry}>{labels.retry}</button>
      </div>
    ) : (
      <p role="status" className="py-6 text-muted">{labels.loading}</p>
    );
  }

  const { subtotal, priced, unpriced } = totals(items, (key) => details[key].price);

  function remove(key: string) {
    updateCart((current) => removeItem(current, key));
    // The button just pressed is gone; keep the keyboard inside the cart.
    requestAnimationFrame(() => list.current?.focus());
  }

  return (
    <div ref={list} tabIndex={-1} className={split ? "grid items-start gap-x-12 lg:grid-cols-[minmax(0,1fr)_22rem]" : undefined}>
      {/* First in the document, so it leads on phones; on wide screens it sits beside the form. */}
      <div className={split ? "lg:sticky lg:top-[calc(var(--header-h)+1rem)] lg:col-start-2 lg:row-start-1 lg:max-h-[calc(100dvh-var(--header-h)-2rem)] lg:overflow-y-auto lg:bg-panel lg:px-5" : undefined}>
      <ul className="divide-y divide-line border-b border-line">
        {items.map((item) => {
          const key = itemKey(item);
          const line = details[key];
          return (
            <li key={key} className="flex gap-3 py-4">
              <div className="relative size-20 shrink-0 bg-panel">
                {line.image.src ? (
                  <Image src={line.image.src} alt={line.image.alt} fill sizes="80px" className="object-contain" />
                ) : (
                  <span className="dark-texture absolute inset-0 bg-[#101014]" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <Link href={line.href} onClick={onNavigate} className="font-bold underline-offset-2 hover:underline">
                  <bdi>{line.name}</bdi>
                </Link>
                <dl className="mt-1 text-sm text-muted">
                  {line.options.map((option) => (
                    <div key={option.label} className="flex flex-wrap gap-x-1.5">
                      <dt>{option.label}:</dt>
                      <dd><bdi>{option.value}</bdi></dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-1 font-bold">
                  {line.price === undefined ? labels.onRequest : formatPrice(line.price * item.quantity, lang)}
                </p>
                {editable ? (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <QuantityInput
                      value={item.quantity}
                      label={fill(labels.quantityOf, { name: line.name })}
                      labels={labels}
                      onChange={(quantity) => updateCart((current) => setQuantity(current, key, quantity))}
                    />
                    <button type="button" aria-label={fill(labels.removeItem, { name: line.name })} className="min-h-11 cursor-pointer px-1 text-sm underline" onClick={() => remove(key)}>
                      {labels.remove}
                    </button>
                  </div>
                ) : (
                  <p className="mt-1 text-sm">{labels.quantity}: {item.quantity}</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <div aria-live="polite" className="py-4">
        {priced > 0 && (
          <p className="flex justify-between gap-4 text-lg font-bold">
            <span>{labels.subtotal}</span>
            <span>{formatPrice(subtotal, lang)}</span>
          </p>
        )}
        {unpriced > 0 && <p className="mt-1 text-sm text-muted">{labels.unpricedNote}</p>}
      </div>
      </div>
      <div className={split ? "min-w-0 lg:col-start-1 lg:row-start-1" : undefined}>{children?.(items, details)}</div>
    </div>
  );
}

export function CheckoutLinks({ lang, labels, onNavigate, viewCart = false }: { lang: Lang; labels: CartLabels; onNavigate?: () => void; viewCart?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <Link data-wa-avoid href={localePath(lang, "/checkout")} onClick={onNavigate} className="label-caps grid min-h-14 place-items-center rounded-[3px] bg-paper px-4 text-sm text-ink">
        {labels.checkout}
      </Link>
      {viewCart && (
        <Link href={localePath(lang, "/cart")} onClick={onNavigate} className="btn">{labels.viewCart}</Link>
      )}
    </div>
  );
}
