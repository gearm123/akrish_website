"use client";

import { useState } from "react";
import { addItem } from "@/lib/cart";
import { openCart, updateCart } from "@/lib/cart-store";
import type { Addable } from "@/lib/view";

export type AddLabels = { addToCart: string; version: string; chooseVersion: string; versionRequired: string };

/** A card's button for a single item, asking first for the version where the item fits only some. */
export function AddToCart({ item, name, labels, small = false }: { item: Addable; name: string; labels: AddLabels; small?: boolean }) {
  const [version, setVersion] = useState("");
  const [missing, setMissing] = useState(false);

  function add(select: HTMLSelectElement | null | undefined) {
    if (item.confirm && !version) {
      setMissing(true);
      select?.focus();
      return;
    }
    const { confirm, ...line } = item;
    updateCart((items) => addItem(items, { ...line, version: confirm ? version : undefined, quantity: 1 }));
    openCart();
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {item.confirm && (
        <select
          value={version}
          required
          aria-label={`${labels.version}: ${name}`}
          aria-invalid={missing && !version}
          onChange={(e) => setVersion(e.target.value)}
          className="h-11 rounded-[3px] border border-field bg-ink px-2 text-sm"
        >
          <option value="">{labels.chooseVersion}</option>
          {item.confirm.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
      )}
      <button type="button" data-wa-avoid onClick={(e) => add(e.currentTarget.parentElement?.querySelector("select"))} className={`btn px-4 py-2 text-sm ${small ? "w-full" : ""}`}>
        {labels.addToCart}
        <span className="sr-only">: {name}</span>
      </button>
      {missing && !version && <p role="alert" className="w-full text-sm font-bold">{labels.versionRequired}</p>}
    </div>
  );
}
