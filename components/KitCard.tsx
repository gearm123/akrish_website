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
    <article className="flex h-full min-w-0 flex-col rounded-lg border border-line bg-panel">
      <div className="relative aspect-[4/3] overflow-hidden rounded-t-lg">
        <Image
          src={color.image}
          alt={fill(labels.imageAlt, { name: kit.name, color: color.name })}
          fill
          sizes="(min-width: 1280px) 300px, (min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover"
        />
        {kit.badge && <span className="absolute start-2 top-2 rounded bg-ink px-2 py-1 text-xs font-bold">{kit.badge}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-sm text-muted">{kit.vehicle}</p>
        <h3 className="text-lg">
          <Link href={kit.href} className="hover:underline">{kit.name}</Link>
        </h3>
        <div role="group" aria-label={labels.colors} className="flex gap-1">
          {kit.swatches.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-label={fill(labels.color, { name: s.name })}
              aria-pressed={s.id === colorId}
              onClick={() => setColorId(s.id)}
              className="grid size-8 place-items-center rounded-full border-2 border-transparent aria-pressed:border-paper"
            >
              <span className="size-5 rounded-full" style={{ backgroundColor: s.hex }} />
            </button>
          ))}
        </div>
        <p className="mt-auto text-xl font-extrabold">{kit.price}</p>
      </div>
    </article>
  );
}
