"use client";

import Link from "next/link";
import { useState } from "react";
import { fill } from "@/lib/i18n";
import type { KitCardData } from "@/lib/view";
import { StackedImage } from "./StackedImage";
import { Swatches } from "./Swatches";

export type KitCardLabels = { color: string; colors: string };

/**
 * `framed` is the small card of the home page strip: the picture on white inside a
 * light grey card. The listing card is large, with its colours under the picture.
 */
export function KitCard({ kit, labels, framed = false }: { kit: KitCardData; labels: KitCardLabels; framed?: boolean }) {
  const model = framed ? kit.vehicle : (kit.vehicle ?? kit.kind);
  const [chosen, setChosen] = useState(kit.color);
  const color = kit.colors.find((c) => c.id === chosen);
  const href = color?.href ?? kit.href;
  const price = color?.price ?? kit.price;
  const src = color?.image ?? kit.image.src;
  return (
    <article className="flex h-full min-w-0 flex-col">
      <div className={`relative ${framed ? "notch bg-panel p-4" : "border border-line bg-white"}`}>
        <div className={`relative aspect-[4/3] overflow-hidden ${framed ? "bg-white" : ""}`}>
          {/* The name link covers this for keyboards and screen readers. */}
          <Link href={href} tabIndex={-1} aria-hidden="true" className="absolute inset-0">
            {src ? (
              <StackedImage
                src={src}
                alt={kit.image.alt}
                others={kit.colors.flatMap((c) => c.image ?? [])}
                sizes={framed ? "(min-width: 1520px) 343px, (min-width: 1024px) 25vw, (min-width: 640px) 50vw, 80vw" : "(min-width: 1520px) 462px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"}
                className={kit.image.cover && !framed ? "object-cover" : "object-contain"}
              />
            ) : (
              <span className="dark-texture block size-full bg-[#101014]" />
            )}
          </Link>
        </div>
        {kit.badges.length > 0 && (
          <p className="absolute start-3 top-3 flex gap-1">
            {kit.badges.map((badge) => (
              <span key={badge} className="label-caps bg-paper px-2.5 py-1 text-[0.625rem] text-ink">{badge}</span>
            ))}
          </p>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 pt-3">
        {(!framed || kit.colors.length > 1) && <Swatches colors={kit.colors} selected={chosen} onSelect={setChosen} label={labels.colors} />}
        <div className="flex items-start justify-between gap-3">
          <h3 className={`min-w-0 leading-tight ${framed ? "text-lg" : "text-xl"}`}>
            <Link href={href} className="hover:underline">{kit.name}</Link>
          </h3>
          {framed && <p className="shrink-0 font-bold">{price}</p>}
        </div>
        {model && <p className="text-[0.8125rem] text-muted"><bdi>{model}</bdi></p>}
        {framed && color && (
          <p className="mt-auto flex items-center gap-2 text-[0.8125rem] text-muted">
            <span aria-hidden="true" className="size-4 rounded-full border border-black/20" style={{ backgroundColor: color.hex }} />
            {fill(labels.color, { name: color.name })}
          </p>
        )}
        {!framed && <p className="mt-auto text-lg font-bold">{price}</p>}
      </div>
    </article>
  );
}
