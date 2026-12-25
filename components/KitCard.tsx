"use client";

import Link from "next/link";
import { useState } from "react";
import type { KitCardData } from "@/lib/view";
import { LogoMark } from "./PhotoSoon";
import { StackedImage } from "./StackedImage";
import { Swatches } from "./Swatches";
import { keep } from "@/lib/keep";

export type KitCardLabels = { colors: string; vat: string; quote: string; versions: string; photoSoon: string };

/**
 * `framed` is the small card of the home page strip: the picture on white inside a
 * light grey card. The listing card is large, with its colours under the picture.
 * Without a photo it is a small light card; a photo makes it the large one. The home page
 * strip keeps one height, with a light panel where the picture goes.
 */
export function KitCard({ kit, labels, framed = false, wide = false }: { kit: KitCardData; labels: KitCardLabels; framed?: boolean; wide?: boolean }) {
  const model = framed ? kit.vehicle : (kit.vehicle ?? kit.kind);
  const [chosen, setChosen] = useState(kit.color);
  // The other colours' pictures load once the card is hovered, touched or focused, not with the page.
  const [wanted, setWanted] = useState(false);
  const want = () => setWanted(true);
  const color = kit.colors.find((c) => c.id === chosen);
  const href = color?.href ?? kit.href;
  const price = color?.price ?? kit.price;
  const src = color?.image ?? kit.image.src;
  const badges = kit.badges.map((badge) => (
    <span key={badge} className="label-caps bg-paper px-2.5 py-1 text-xs lg:text-[0.625rem] text-ink">{badge}</span>
  ));
  const cost = kit.doors ? (
    <dl className="text-sm">
      {kit.doors.map((door) => (
        <div key={door.label} className="flex flex-wrap gap-x-1.5">
          <dt>{door.label}:</dt>
          <dd className="font-bold"><bdi>{door.price}</bdi></dd>
        </div>
      ))}
      <dd className="text-xs text-muted">{labels.vat}</dd>
    </dl>
  ) : kit.quoteHref ? null : (
    <p className={framed || !src ? "font-bold" : "mt-auto text-lg font-bold"}>
      {price} <span className="text-xs font-normal text-muted">{labels.vat}</span>
    </p>
  );
  const ask = kit.quoteHref && (
    <a href={kit.quoteHref} target="_blank" rel="noopener noreferrer" className={`btn relative self-start px-4 py-2 text-sm ${framed || !src ? "" : "mt-auto"}`}>
      {labels.quote}
    </a>
  );
  const versions = kit.versions && (
    <p data-shared className="text-[0.8125rem] font-bold">
      {labels.versions}: <bdi>{kit.versions}</bdi>
    </p>
  );

  if (!src && !framed) {
    return (
      // The logo has its own column beside the text, narrower on a narrow card.
      <article className="@container flex h-full min-h-36 min-w-0 border border-line bg-white p-4">
        <div className="flex w-full items-center gap-3">
          <div className="flex min-w-0 flex-1 flex-col items-start gap-1 self-stretch">
            <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
              {labels.photoSoon}
              {badges}
            </p>
            <h3 className="text-lg leading-tight">
              <Link href={href} className="tap-text hover:underline">{keep(kit.name)}</Link>
            </h3>
            {model && <p className="text-[0.8125rem] text-muted"><bdi>{keep(model)}</bdi></p>}
            {versions}
            <div className="mt-auto">{cost}</div>
            {ask}
          </div>
          <LogoMark className="w-16 shrink-0 @sm:w-28" />
        </div>
      </article>
    );
  }

  return (
    // Positioned, so the screen-reader text stays in the card and a swipe row can clip it.
    <article
      className="relative flex h-full min-w-0 flex-col"
      onPointerEnter={(e) => e.pointerType === "mouse" && want()}
      onTouchStart={want}
      onFocusCapture={want}
      onClickCapture={want}
    >
      <div className={`relative ${framed ? "notch bg-panel p-4" : `border border-line bg-white ${wide ? "lg:border-transparent" : ""}`}`}>
        <div className={`relative aspect-[4/3] overflow-hidden ${framed ? "bg-white" : ""}`}>
          {/* The name link covers this for keyboards and screen readers. */}
          <Link href={href} tabIndex={-1} aria-hidden="true" className="absolute inset-0">
            {!src ? (
              <span className="flex size-full flex-col items-center justify-center gap-3">
                <LogoMark className="w-1/2" />
                <span className="text-sm text-muted">{labels.photoSoon}</span>
              </span>
            ) : (
            <StackedImage
              quality={kit.image.note ? 60 : 75}
              src={src}
              alt={kit.image.alt}
              others={wanted ? kit.colors.flatMap((c) => c.image ?? []) : []}
              sizes={(kit.image.note ? "(max-width: 639px) 66vw, " : "") + (framed ? "(min-width: 1520px) 343px, (min-width: 1024px) 25vw, (min-width: 640px) 50vw, 80vw" : wide ? "(min-width: 1760px) 560px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" : "(min-width: 1520px) 462px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw")}
              className={kit.image.cover && !framed ? "object-cover" : "object-contain"}
            />
            )}
          </Link>
        </div>
        {badges.length > 0 && <p className="absolute start-3 top-3 flex gap-1">{badges}</p>}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 pt-3 max-lg:gap-3">
        {kit.image.note && <p data-shared className="text-xs text-muted">{kit.image.note}</p>}
        {/* Holds the swatches' row, so cards with and without them are equally high. */}
        {framed && kit.colors.length === 0 && <div aria-hidden="true" className="h-8 sm:h-9" />}
        <Swatches colors={kit.colors} selected={chosen} onSelect={setChosen} label={labels.colors} max={6} moreHref={kit.href} />
        {/* The small card keeps two lines for the name (three below desktop width) and one for the vehicle, so prices line up across cards. */}
        <h3 className={`min-w-0 leading-tight ${framed ? "line-clamp-3 min-h-[3lh] text-lg xl:line-clamp-2 xl:min-h-[2lh]" : "text-xl"}`}>
          <Link href={href} className="tap-text hover:underline">{keep(kit.name)}</Link>
        </h3>
        {(model || framed) && <p className="min-h-[1lh] text-[0.8125rem] text-muted"><bdi>{model && keep(model)}</bdi></p>}
        {!src && <p className="sr-only">{labels.photoSoon}</p>}
        {versions}
        {cost && <div className={framed ? "" : "mt-auto"}>{cost}</div>}
        {ask}
      </div>
    </article>
  );
}
