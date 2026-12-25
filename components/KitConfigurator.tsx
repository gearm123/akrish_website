"use client";

import Image from "@/components/VersionedImage";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { framed, pictureWith, type Frame } from "@/data/demo-renders";
import { versioned } from "@/lib/asset";
import { addItem, maxColorChange, maxLettering } from "@/lib/cart";
import { openCart, updateCart } from "@/lib/cart-store";
import { fill } from "@/lib/i18n";
import { formatPrice } from "@/lib/price";
import type { Coverage, KitVariant, Lang } from "@/lib/types";
import { doorQuery, findVariant, variantQuery } from "@/lib/variants";
import type { ColorOption } from "@/lib/view";
import { QuantityInput } from "./CartContents";
import { PhotoSoon } from "./PhotoSoon";
import { ShareButtons, type ShareLabels } from "./ShareButtons";
import { StackedImage } from "./StackedImage";
import { Swatches } from "./Swatches";
import { ZoomButton } from "./ZoomButton";

export type Choice = { id: string; name: string };
/** A product sold alone too, offered here as an addition. */
export type Extra = { slug: string; designCode: string; catalogId?: number; name: string; href: string; price?: number; material: boolean; finish: boolean; years: number[] };
/** One of a set's two door options, ordered under its own code. */
export type Door = { id: "without" | "with"; designCode: string; catalogId: number; label: string; price: number };
type Props = {
  /** What goes into the cart besides the choices made here. */
  kit: { slug: string; designCode: string; catalogId?: number };
  extras: Extra[];
  /** For a set sold without and with doors, and which the address asked for. */
  doors?: Door[];
  initialDoor?: string;
  /** The colours and coverages on sale, and which of them the address asked for. */
  variants: KitVariant[];
  colors: ColorOption[];
  initial: { color?: string; coverage?: string };
  materials: (Choice & { texture?: string })[];
  finishes: Choice[];
  /** Model years, newest first. Empty while unknown, and then there is no year to choose. */
  years: number[];
  /** Replaces the variant's own picture: a temporary photo, or the plain picture of a product without colours. */
  /** `note` replaces the words under it, for a photo of the vehicle without the decals. */
  picture?: { src: string; cover?: boolean; note?: string };
  alt: string;
  /** Installed photos, after the main picture. */
  photos: { src: string; alt: string }[];
  labels: {
    year: string; chooseYear: string; colorChange: string; colorChangeHint: string; lettering: string; material: string; finish: string; gallery: string; showImage: string; preview: string; previewParts: string; addToCart: string; quantity: string; increase: string; decrease: string;
    color: string; addExtras: string; coverage: string; version: string; chooseVersion: string; versionNote: string; versionRequired: string; materialNote: string; total: string; doors: { legend: string }; photoSoon: string; coverages: Record<Coverage, string>; zoom: string; close: string;
  };
  lang: Lang;
  /** The base price of a product without colours. Omitted for kits sold by quote. */
  price?: number;
  priceLabels: { price: string; vat: string; quote: string };
  /** For a product sold by quote: the WhatsApp message asking for one. */
  quoteHref?: string;
  /** The versions to choose from, when the product fits only some of its model's. */
  versions?: string[];
  /** Server-rendered name, facts below the price, and text below the selectors. */
  heading: ReactNode;
  facts: ReactNode;
  children: ReactNode;
  /** Credit under the picture, when its licence asks for one. */
  credit?: string;
  /** The pictures also colour parts that are not in the set. */
  tinted?: boolean;
  /** Where the vehicle is in a drawn picture. */
  frame?: Frame;
  /** Previous and next design, at the top of the options. */
  pager?: ReactNode;
  /** The page's full address, without the chosen colour. */
  share: { url: string; title: string; labels: ShareLabels };
};

const chip =
  "flex min-h-11 cursor-pointer items-center gap-2 rounded-[3px] border border-field px-3 has-checked:border-paper has-checked:bg-paper has-checked:text-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--color-focus)";

export function KitConfigurator({ kit, extras, doors, initialDoor, variants, colors, initial, materials, finishes, years, picture, alt, photos, labels, lang, price, priceLabels, quoteHref, versions, heading, facts, children, credit, tinted, frame, pager, share }: Props) {
  const [variant, setVariant] = useState(() => findVariant(variants, initial.color, initial.coverage));
  const [material, setMaterial] = useState(materials[0]?.id);
  const [finish, setFinish] = useState(finishes[0]?.id);
  const [view, setView] = useState(0);
  const [quantity, setQuantity] = useState(1);
  // As on a card: the other versions' pictures wait until the options are used.
  const [wanted, setWanted] = useState(false);
  const want = () => setWanted(true);
  const [year, setYear] = useState("");
  const [colorChange, setColorChange] = useState("");
  const [lettering, setLettering] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const [version, setVersion] = useState("");
  const [missing, setMissing] = useState(false);
  const [doorId, setDoorId] = useState(initialDoor === "with" ? "with" : "without");
  const door = doors?.find((d) => d.id === doorId);
  // The page's own add or quote button. While it is off screen, a bar at the bottom stands in.
  const main = useRef<HTMLElement | null>(null);
  const [away, setAway] = useState(false);
  const setMain = (element: HTMLElement | null) => {
    main.current = element;
  };
  useEffect(() => {
    // Behind the sticky header counts as off screen.
    const header = document.querySelector<HTMLElement>(".site-header")?.offsetHeight ?? 0;
    const observer = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting), { rootMargin: `-${header}px 0px 0px 0px` });
    observer.observe(main.current!);
    return () => observer.disconnect();
  }, []);
  const versionField = useRef<HTMLSelectElement>(null);

  const added = extras.filter((extra) => chosen.includes(extra.slug));
  const pictured = (image: string) => pictureWith(kit.designCode, image, added.map((extra) => extra.catalogId));
  // Thumbnails keep the set's own picture; the large one follows what is added to it.
  const plain = picture?.src ?? variant?.image ?? "";
  const cover = { src: pictured(plain), alt, cover: picture?.cover };
  const images = [cover, ...photos.map((photo) => ({ ...photo, cover: true }))];
  // Both pictures of every colour wait in the box, so neither choice flashes.
  const others = variants.flatMap((v) => [v.image, ...extras.map((extra) => pictureWith(kit.designCode, v.image, [extra.catalogId]))]);
  const offered = variants.filter((v) => v.color === variant?.color && v.coverage);
  const basePrice = door ? door.price : variant ? variant.price : price;
  const extrasPrice = added.reduce((sum, extra) => sum + (extra.price ?? 0), 0);
  const total = basePrice === undefined ? undefined : (basePrice + extrasPrice) * quantity;

  function choose(color: string, coverage?: string) {
    const next = findVariant(variants, color, coverage)!;
    setVariant(next);
    setView(0);
    // The address follows the choice, so it can be shared; no new step in the browser's history.
    window.history.replaceState(null, "", `${window.location.pathname}${variantQuery({ variants }, next)}`);
  }

  function chooseDoor(id: string) {
    setDoorId(id);
    window.history.replaceState(null, "", `${window.location.pathname}${doorQuery(id as Door["id"])}`);
  }

  function add() {
    if (versions && !version) {
      setMissing(true);
      versionField.current?.focus();
      return;
    }
    // Each addition is a cart line of its own, in the same material and finish.
    const lines = added.map((extra) => ({
      slug: extra.slug,
      designCode: extra.designCode,
      catalogId: extra.catalogId,
      material: extra.material ? material : undefined,
      finish: extra.finish ? finish : undefined,
      year: extra.years.includes(Number(year)) ? Number(year) : undefined,
      quantity,
    }));
    updateCart((items) => lines.reduce(addItem, addItem(items, {
      ...kit,
      ...(door ? { designCode: door.designCode, catalogId: door.catalogId } : {}),
      color: variant?.color,
      coverage: variant?.coverage,
      material,
      finish,
      year: Number(year) || undefined,
      version: versions ? version : undefined,
      colorChange: colorChange.trim() || undefined,
      lettering: lettering.trim() || undefined,
      quantity,
    })));
    openCart();
  }
  const fit = (index: number) => (images[index].cover ? "object-cover" : "object-contain");
  // A drawn vehicle's box takes its shape, so it fills 90% of the width with an even margin.
  // The width follows the height limit, so the shape holds there too.
  const box = frame && cover.src.startsWith("/images/demo/") ? framed(frame) : undefined;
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

  // Nothing to show: a light panel stands in, and nothing is said about a preview.
  const bare = !cover.src && images.length === 1;

  return (
    <div
      className="grid items-start gap-8 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:grid-cols-[minmax(0,815fr)_minmax(0,540fr)]"
      onPointerOver={(e) => e.pointerType === "mouse" && want()}
      onFocusCapture={want}
      onClickCapture={want}
    >
      <div className="min-w-0 md:sticky md:top-[calc(var(--header-h)+1rem)]">
        {bare ? (
          <PhotoSoon label={labels.photoSoon} />
        ) : (
        <>
        {/* The box keeps its shape, so switching pictures moves nothing. */}
        <div
          className={`relative overflow-hidden bg-white ${box ? "-mx-4 md:mx-auto md:w-full md:max-w-[calc((100dvh-var(--header-h)-6rem)*var(--aspect))]" : "-mx-4 aspect-[4/3] max-h-[calc(100dvh-var(--header-h)-8rem)] md:mx-0"}`}
          style={box && ({ aspectRatio: box.aspect, "--aspect": box.aspect } as CSSProperties)}
        >
          {images[view].src ? (
            <>
              {box && view === 0 ? (
                <div className="absolute" style={box.picture}>
                  <StackedImage src={images[view].src} alt={images[view].alt} others={wanted ? others : []} sizes="(min-width: 768px) 80vw, 130vw" className="object-contain" priority />
                </div>
              ) : (
                <StackedImage src={images[view].src} alt={images[view].alt} others={picture || !wanted ? [] : others} sizes="(min-width: 768px) 60vw, 100vw" className={fit(view)} quality={picture?.note ? 60 : 75} priority />
              )}
              <ZoomButton src={images[view].src} alt={images[view].alt} label={labels.zoom} close={labels.close} />
            </>
          ) : (
            <span role="img" aria-label={images[view].alt} className="dark-texture absolute inset-0 bg-[#101014]" />
          )}
        </div>
        {images.length > 1 && (
          <ul aria-label={labels.gallery} className="mt-3 grid grid-cols-5 gap-2 lg:grid-cols-8">
            {images.map((image, i) => (
              <li key={i === 0 ? plain : image.src}>
                <button
                  type="button"
                  aria-label={fill(labels.showImage, { number: String(i + 1) })}
                  aria-pressed={i === view}
                  onClick={() => setView(i)}
                  className="relative block aspect-[4/3] w-full border-2 border-transparent bg-panel aria-pressed:border-paper"
                >
                  <Image src={i === 0 ? plain : image.src} alt="" fill sizes="(min-width: 768px) 12vw, 20vw" className={fit(i)} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <p data-shared className="mt-3 text-sm text-muted">
          {picture?.note ?? labels.preview}
          {/* Only the drawn versions have tinted parts. */}
          {tinted && ` ${labels.previewParts}`}
        </p>
        {credit && <p data-shared dir="ltr" className="mt-1 text-xs text-muted rtl:text-right">{credit}</p>}
        </>
        )}
      </div>
      <div className="min-w-0">
        {pager}
        {colors.length > 0 && (
          <div>
            <p className="label-caps mb-2">
              {labels.color}: <span aria-live="polite">{colors.find((c) => c.id === variant?.color)?.name}</span>
            </p>
            <Swatches colors={colors} selected={variant?.color} onSelect={(id) => choose(id, variant?.coverage)} label={labels.color} large />
          </div>
        )}
        {offered.length > 1 &&
          group(labels.coverage, "coverage", offered.map((v) => ({ id: v.coverage!, name: labels.coverages[v.coverage!] })), variant?.coverage, (id) => choose(variant!.color, id))}
        <div className="mt-5">{heading}</div>
        {basePrice !== undefined && (
          <div className="mt-4 border-t border-line pt-4">
            <p aria-live="polite" className="text-3xl font-bold">
              <span className="sr-only">{priceLabels.price}: </span>
              {formatPrice(basePrice, lang)}
            </p>
            <p className="mt-1 text-sm text-muted">{priceLabels.vat}</p>
          </div>
        )}
        {facts}
        {doors && group(labels.doors.legend, "doors", doors.map((d) => ({ id: d.id, name: `${d.label} · ${formatPrice(d.price, lang)}` })), doorId, chooseDoor)}
        {quoteHref ? (
          <a ref={setMain} data-wa-avoid href={quoteHref} target="_blank" rel="noopener noreferrer" className="label-caps mt-4 grid min-h-14 place-items-center rounded-[3px] bg-paper px-3 text-center text-sm text-ink">
            {priceLabels.quote}
          </a>
        ) : (
          <>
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
                          <img src={versioned(m.texture)} alt="" width={60} height={60} className="aspect-square w-full border border-black/15" />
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
            {(materials.length > 0 || finishes.length > 0) && <p data-shared className="mt-2 text-sm text-muted">{labels.materialNote}</p>}
            {versions && (
              <label className="mt-4 block">
                <span className="label-caps">{labels.version}</span>
                <span className="mt-1 block text-sm text-muted">{labels.versionNote}</span>
                <select
                  ref={versionField}
                  value={version}
                  required
                  aria-invalid={missing && !version}
                  onChange={(e) => setVersion(e.target.value)}
                  className={textField}
                >
                  <option value="">{labels.chooseVersion}</option>
                  {versions.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
                {missing && !version && <span role="alert" className="mt-1 block text-sm font-bold">{labels.versionRequired}</span>}
              </label>
            )}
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
            {extras.length > 0 && (
              <div data-shared className="mt-5">
                <fieldset>
                  <legend className="label-caps mb-2">{labels.addExtras}</legend>
                  <ul className="space-y-2">
                    {extras.map((extra) => (
                      <li key={extra.slug} className="flex items-center gap-3">
                        <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3">
                          <input
                            type="checkbox"
                            checked={chosen.includes(extra.slug)}
                            onChange={(e) => setChosen((old) => (e.target.checked ? [...old, extra.slug] : old.filter((slug) => slug !== extra.slug)))}
                            className="size-5 shrink-0"
                          />
                          <span className="min-w-0 flex-1">
                            <Link href={extra.href} className="tap-text underline">{extra.name}</Link>
                          </span>
                        </label>
                        <bdi className="font-bold">{extra.price === undefined ? priceLabels.quote : formatPrice(extra.price, lang)}</bdi>
                      </li>
                    ))}
                  </ul>
                </fieldset>
              </div>
            )}
            {total !== undefined && (added.length > 0 || quantity > 1) && (
              <p aria-live="polite" className="mt-4 flex justify-between gap-4 border-t border-line pt-3 text-xl font-bold">
                <span>{labels.total}</span>
                <bdi>{formatPrice(total, lang)}</bdi>
              </p>
            )}
            <div className="mt-3 flex gap-3">
              <QuantityInput value={quantity} label={labels.quantity} labels={labels} onChange={setQuantity} />
              <button ref={setMain} type="button" data-wa-avoid onClick={add} className="label-caps min-h-14 min-w-0 flex-1 cursor-pointer rounded-[3px] bg-paper px-3 text-sm text-ink">
                {labels.addToCart}
              </button>
            </div>
          </>
        )}
        {children}
        <ShareButtons url={`${share.url}${variantQuery({ variants }, variant) || doorQuery(door?.id)}`} title={share.title} labels={share.labels} />
      </div>
      {/* Phones and tablets only: from lg up the options sit beside the picture. */}
      {away && (
        <div data-buy-bar className="fixed inset-x-0 bottom-0 z-20 flex items-center gap-3 border-t border-line bg-ink px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] lg:hidden">
          {total !== undefined && (
            <p className="text-xl font-bold">
              <span className="sr-only">{priceLabels.price}: </span>
              <bdi>{formatPrice(total, lang)}</bdi>
            </p>
          )}
          {quoteHref ? (
            <a href={quoteHref} target="_blank" rel="noopener noreferrer" className="label-caps grid min-h-12 flex-1 place-items-center rounded-[3px] bg-paper px-3 text-center text-sm text-ink">
              {priceLabels.quote}
            </a>
          ) : (
            <button type="button" onClick={add} className="label-caps min-h-12 min-w-0 flex-1 cursor-pointer rounded-[3px] bg-paper px-3 text-sm text-ink">
              {labels.addToCart}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
