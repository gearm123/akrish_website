"use client";

import Image from "@/components/VersionedImage";
import Link from "next/link";
import { useState } from "react";
import { addItem } from "@/lib/cart";
import { openCart, updateCart } from "@/lib/cart-store";
import type { ItemRow } from "@/lib/view";
import { keep } from "@/lib/keep";

type Labels = { rowNote: string; addToCart: string; quote: string; vat: string; newTab: string; version: string; chooseVersion: string; versionRequired: string };

const button = "label-caps grid min-h-11 cursor-pointer place-items-center rounded-[3px] px-3 text-center text-xs";

function Row({ row, labels }: { row: ItemRow; labels: Labels }) {
  const [version, setVersion] = useState("");
  const [missing, setMissing] = useState(false);

  function add(select: HTMLSelectElement | null | undefined) {
    if (row.confirm && !version) {
      setMissing(true);
      select?.focus();
      return;
    }
    const { slug, designCode, catalogId, material, finish } = row;
    updateCart((items) => addItem(items, { slug, designCode, catalogId, material, finish, version: row.confirm ? version : undefined, quantity: 1 }));
    openCart();
  }

  return (
    <article className="flex h-full min-w-0 flex-wrap items-center gap-x-3 gap-y-2 border border-line bg-white p-3">
      {row.image && (
        <span className="relative size-14 shrink-0 bg-panel">
          <Image src={row.image} alt="" fill sizes="56px" className="object-contain" />
        </span>
      )}
      <div className="min-w-0 flex-1 basis-40">
        <h3 className="font-sans text-base leading-tight font-bold normal-case">
          <Link href={row.href} className="tap-text hover:underline">{keep(row.name)}</Link>
        </h3>
        {row.versions && (
          <p className="text-[0.8125rem] text-muted">
            {labels.version}: <bdi>{row.versions}</bdi>
          </p>
        )}
        {row.price && (
          <p className="font-bold">
            {row.price} <span className="text-xs font-normal text-muted">{labels.vat}</span>
          </p>
        )}
      </div>
      {row.quoteHref ? (
        <a href={row.quoteHref} target="_blank" rel="noopener noreferrer" className={`${button} border border-paper`}>
          {labels.quote}
          <span className="sr-only">: {row.name} ({labels.newTab})</span>
        </a>
      ) : (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {row.confirm && (
            <select
              value={version}
              required
              aria-label={`${labels.version}: ${row.name}`}
              aria-invalid={missing && !version}
              onChange={(e) => setVersion(e.target.value)}
              className="h-11 rounded-[3px] border border-field bg-ink px-2 text-sm"
            >
              <option value="">{labels.chooseVersion}</option>
              {row.confirm.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          )}
          <button type="button" data-wa-avoid onClick={(e) => add(e.currentTarget.parentElement?.querySelector("select"))} className={`${button} bg-paper text-ink`}>
            {labels.addToCart}
            <span className="sr-only">: {row.name}</span>
          </button>
          {missing && !version && <p role="alert" className="w-full text-end text-sm font-bold">{labels.versionRequired}</p>}
        </div>
      )}
    </article>
  );
}

/** Extras and single items: two compact rows across, one on a phone. */
export function ItemRows({ rows, labels }: { rows: ItemRow[]; labels: Labels }) {
  return (
    <>
      {/* Only a row that is added to the cart in a material and finish. */}
      {rows.some((row) => row.price && row.material) && <p className="-mt-2 mb-4 text-sm text-muted">{labels.rowNote}</p>}
      <ul className="grid gap-3 md:grid-cols-2">
        {rows.map((row) => (
          <li key={row.slug} className="min-w-0">
            <Row row={row} labels={labels} />
          </li>
        ))}
      </ul>
    </>
  );
}
