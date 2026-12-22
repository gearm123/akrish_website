"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { fill } from "@/lib/i18n";
import type { KitCardData } from "@/lib/view";

export type KitCardLabels = { color: string; colors: string; imageAlt: string };

export function KitCard({ kit, labels }: { kit: KitCardData; labels: KitCardLabels }) {
  const [colorId, setColorId] = useState(kit.swatches[0].id);
  const color = kit.swatches.find((s) => s.id === colorId)!;

  return (
    <article className="flex h-full min-w-0 flex-col">
      <div className="notch relative aspect-[4/3] overflow-hidden bg-panel">
        <Image
          src={color.image}
          alt={fill(labels.imageAlt, { name: kit.name, color: color.name })}
          fill
          sizes="(min-width: 1440px) 328px, (min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover"
        />
        {kit.badge && <span className="label-caps absolute start-3 top-3 bg-paper px-2.5 py-1 text-[0.625rem] text-ink">{kit.badge}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 pt-3">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 text-lg leading-tight">
            <Link href={kit.href} className="hover:underline">{kit.name}</Link>
          </h3>
          <p className="shrink-0 font-bold">{kit.price}</p>
        </div>
        {kit.vehicle && <p className="text-[0.8125rem] text-muted">{kit.vehicle}</p>}
        <div role="group" aria-label={labels.colors} className="-ms-1.5 mt-auto flex">
          {kit.swatches.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-label={fill(labels.color, { name: s.name })}
              aria-pressed={s.id === colorId}
              onClick={() => setColorId(s.id)}
              className="grid size-8 place-items-center rounded-full border-2 border-transparent aria-pressed:border-paper"
            >
              <span className="size-5 rounded-full border border-black/20" style={{ backgroundColor: s.hex }} />
            </button>
          ))}
        </div>
      </div>
    </article>
  );
}
