import Image from "next/image";
import Link from "next/link";
import { fill } from "@/lib/i18n";
import type { KitCardData } from "@/lib/view";

export type KitCardLabels = { color: string };

export function KitCard({ kit, labels }: { kit: KitCardData; labels: KitCardLabels }) {
  return (
    <article className="flex h-full min-w-0 flex-col">
      <div className="notch relative aspect-[4/3] overflow-hidden bg-panel">
        <Image
          src={kit.image.src}
          alt={kit.image.alt}
          fill
          sizes="(min-width: 1440px) 328px, (min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
          className="object-contain"
        />
        {kit.badges.length > 0 && (
          <p className="absolute start-3 top-3 flex gap-1">
            {kit.badges.map((badge) => (
              <span key={badge} className="label-caps bg-paper px-2.5 py-1 text-[0.625rem] text-ink">{badge}</span>
            ))}
          </p>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 pt-3">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 text-lg leading-tight">
            <Link href={kit.href} className="hover:underline">{kit.name}</Link>
          </h3>
          <p className="shrink-0 font-bold">{kit.price}</p>
        </div>
        {kit.vehicle && <p className="text-[0.8125rem] text-muted">{kit.vehicle}</p>}
        {kit.color && (
          <p className="mt-auto flex items-center gap-2 text-[0.8125rem] text-muted">
            <span aria-hidden="true" className="size-4 rounded-full border border-black/20" style={{ backgroundColor: kit.color.hex }} />
            {fill(labels.color, { name: kit.color.name })}
          </p>
        )}
      </div>
    </article>
  );
}
