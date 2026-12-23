"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { addItem, maxColorChange, maxLettering } from "@/lib/cart";
import { openCart, updateCart } from "@/lib/cart-store";
import { fill } from "@/lib/i18n";
import { formatPrice } from "@/lib/price";
import type { Lang } from "@/lib/types";
import { QuantityInput } from "./CartContents";

export type Choice = { id: string; name: string };
type Props = {
  /** What goes into the cart besides the choices made here. */
  kit: { slug: string; designCode: string; color?: string };
  materials: (Choice & { texture?: string })[];
  finishes: Choice[];
  /** Model years, newest first. Empty while unknown, and then there is no year to choose. */
  years: number[];
  /** The kit first, then installed photos. `cover` marks a photo; flat artwork is shown whole. */
  images: { src: string; alt: string; cover?: boolean }[];
  labels: { year: string; chooseYear: string; colorChange: string; colorChangeHint: string; lettering: string; material: string; finish: string; gallery: string; showImage: string; preview: string; addToCart: string; quantity: string; increase: string; decrease: string };
  lang: Lang;
  /** One unit's base price. Omitted for kits sold by quote. */
  price?: number;
  /** What a chosen material or finish adds, by id. Omitted when the CRM sets prices. */
  additions?: { material: Record<string, number>; finish: Record<string, number> };
  priceLabels: { price: string; note: string; onRequest: string };
  /** Server-rendered text above the price, between it and the selectors, and below them. */
  intro: ReactNode;
  facts: ReactNode;
  children: ReactNode;
};

const chip =
  "flex min-h-11 cursor-pointer items-center gap-2 rounded-[3px] border border-field px-3 has-checked:border-paper has-checked:bg-paper has-checked:text-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--color-focus)";

export function KitConfigurator({ kit, materials, finishes, years, images, labels, lang, price, additions, priceLabels, intro, facts, children }: Props) {
  const [material, setMaterial] = useState(materials[0]?.id);
  const [finish, setFinish] = useState(finishes[0]?.id);
  const [view, setView] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [year, setYear] = useState("");
  const [colorChange, setColorChange] = useState("");
  const [lettering, setLettering] = useState("");

  const unitPrice = price === undefined ? undefined : price + (additions?.material[material ?? ""] ?? 0) + (additions?.finish[finish ?? ""] ?? 0);

  function add() {
    updateCart((items) => addItem(items, {
      ...kit,
      material,
      finish,
      year: Number(year) || undefined,
      colorChange: colorChange.trim() || undefined,
      lettering: lettering.trim() || undefined,
      quantity,
    }));
    openCart();
  }
  const fit = (index: number) => (images[index].cover ? "object-cover" : "object-contain");
  const textField = "mt-2 block h-12 w-full rounded-[3px] border border-field bg-ink px-3 text-base";

  function group(legend: string, field: string, choices: Choice[], selected: string | undefined, onSelect: (id: string) => void) {
    if (choices.length === 0) return null;
    return (
      <fieldset className="mt-4">
        <legend className="label-caps mb-2">{legend}</legend>
        <div className="flex flex-wrap gap-2">
          {choices.map((c) => (
            <label key={c.id} className={chip}>
              <input type="radio" name={field} value={c.id} checked={c.id === selected} onChange={() => onSelect(c.id)} className="sr-only" />
              {c.name}
            </label>
          ))}
        </div>
      </fieldset>
    );
  }

  return (
    <div className="grid items-start gap-8 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-12">
      <div className="min-w-0 md:sticky md:top-[calc(var(--header-h)+1rem)]">
        {/* The box keeps its shape, so switching pictures moves nothing. */}
        <div className="relative aspect-[4/3] max-h-[calc(100dvh-var(--header-h)-8rem)] w-full overflow-hidden border border-line bg-white">
          {images[view].src ? (
            <Image
              key={view}
              src={images[view].src}
              alt={images[view].alt}
              fill
              loading="eager"
              fetchPriority="high"
              sizes="(min-width: 768px) 60vw, 100vw"
              className={fit(view)}
            />
          ) : (
            <span role="img" aria-label={images[view].alt} className="dark-texture absolute inset-0 bg-[#101014]" />
          )}
        </div>
        {images.length > 1 && (
          <ul aria-label={labels.gallery} className="mt-3 grid grid-cols-5 gap-3">
            {images.map((image, i) => (
              <li key={image.src}>
                <button
                  type="button"
                  aria-label={fill(labels.showImage, { number: String(i + 1) })}
                  aria-pressed={i === view}
                  onClick={() => setView(i)}
                  className="relative block aspect-[4/3] w-full border-2 border-transparent bg-panel aria-pressed:border-paper"
                >
                  <Image src={image.src} alt="" fill sizes="(min-width: 768px) 12vw, 20vw" className={fit(i)} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <p data-shared className="mt-3 text-sm text-muted">
          {labels.preview}
        </p>
      </div>
      <div className="min-w-0">
        {intro}
        <p aria-live="polite" className="mt-4 border-t border-line pt-4 text-3xl font-bold">
          <span className="sr-only">{priceLabels.price}: </span>
          {unitPrice === undefined ? priceLabels.onRequest : formatPrice(unitPrice, lang)}
        </p>
        {unitPrice !== undefined && <p className="mt-1 text-sm text-muted">{priceLabels.note}</p>}
        {facts}
        {materials.length > 0 && (
          <fieldset className="mt-4">
            <legend className="label-caps mb-2">{labels.material}</legend>
            <div className="flex flex-wrap gap-3">
              {materials.map((m) => (
                <label key={m.id} className="w-16 cursor-pointer text-center text-sm">
                  <input type="radio" name="material" value={m.id} checked={m.id === material} onChange={() => setMaterial(m.id)} className="peer sr-only" />
                  <span className="block rounded-[3px] border-2 border-transparent p-0.5 peer-checked:border-paper peer-focus-visible:outline-3 peer-focus-visible:outline-(--color-focus)">
                    {m.texture ? (
                      // A tiny local SVG: nothing for the image optimizer to do.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.texture} alt="" width={60} height={60} className="aspect-square w-full border border-black/15" />
                    ) : (
                      <span className="block aspect-square w-full bg-panel" />
                    )}
                  </span>
                  <span className="mt-1 block peer-checked:font-bold">{m.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {group(labels.finish, "finish", finishes, finish, setFinish)}
        {years.length > 0 && (
          <label className="mt-4 block">
            <span className="label-caps">{labels.year}</span>
            <select value={year} onChange={(e) => setYear(e.target.value)} className={textField}>
              <option value="">{labels.chooseYear}</option>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
        )}
        <label className="mt-4 block">
          <span className="label-caps">{labels.colorChange}</span>
          <input type="text" value={colorChange} maxLength={maxColorChange} placeholder={labels.colorChangeHint} onChange={(e) => setColorChange(e.target.value)} className={textField} />
        </label>
        <label className="mt-3 block">
          <span className="label-caps">{labels.lettering}</span>
          <input type="text" value={lettering} maxLength={maxLettering} onChange={(e) => setLettering(e.target.value)} className={textField} />
        </label>
        <div className="mt-5 flex gap-3">
          <QuantityInput value={quantity} label={labels.quantity} labels={labels} onChange={setQuantity} />
          <button type="button" onClick={add} className="label-caps min-h-14 min-w-0 flex-1 cursor-pointer rounded-[3px] bg-paper px-3 text-sm text-ink">
            {labels.addToCart}
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
