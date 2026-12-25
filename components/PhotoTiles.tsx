import Image from "@/components/VersionedImage";
import Link from "next/link";
import { keep } from "@/lib/keep";

/** `drawn` is a picture of a design on white, shown whole with the name under it. */
export type Tile = { name: string; href: string; image?: string; drawn?: boolean; count?: string; years?: string };

/**
 * Large links to brands or models. Without a picture of that very thing the tile stays dark
 * and plain. All tiles of a grid are equally high: tall when any has a picture, else short.
 */
export function PhotoTiles({ title, items, compact = false }: { title: string; items: Tile[]; compact?: boolean }) {
  if (items.length === 0) return null;
  // A drawn picture shares the tile with the name, so those grids are taller still.
  const shape = items.some((t) => t.drawn) ? "aspect-[4/5] md:aspect-square lg:aspect-[6/5]" : "aspect-square md:aspect-[4/3]";
  const tall = items.some((t) => t.image);
  return (
    <section className="mb-12">
      <h2 className="mb-6 border-b border-paper pb-3 text-2xl">{keep(title)}</h2>
      <ul className={`grid auto-rows-fr grid-cols-2 gap-3 md:gap-5 ${compact ? "md:grid-cols-3 lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        {/* Those with a picture first. */}
        {[...items].sort((a, b) => Number(!a.image) - Number(!b.image)).map((tile) => (
          <li key={tile.href}>
            <Link href={tile.href} className={`notch dark-texture group relative isolate flex h-full w-full flex-col justify-end overflow-hidden bg-[#101014] text-white focus-visible:-outline-offset-4 ${tall ? shape : "aspect-[8/3] min-h-24"}`}>
              {tile.image && (
                // A photo lies under the words; a drawn picture has its own white area above them.
                <span className={tile.drawn ? "relative min-h-0 flex-1 bg-white" : "absolute inset-0 -z-20"}>
                  <Image
                    src={tile.image}
                    alt=""
                    fill
                    sizes="(min-width: 1520px) 462px, (min-width: 1024px) 33vw, 50vw"
                    className={`transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none ${tile.drawn ? "object-contain" : "object-cover"}`}
                  />
                  {!tile.drawn && <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/85 via-black/25 to-transparent" />}
                </span>
              )}
              <span className={`relative block min-w-0 p-3 group-hover:underline ${tall ? "md:px-5" : "md:px-5 md:py-3"}`}>
                {tile.count && <span className="label-caps mb-1 block text-xs lg:text-[0.625rem] text-white/80">{tile.count}</span>}
                <span className={`font-heading block font-black uppercase leading-tight ${compact ? "text-lg md:text-2xl" : "text-xl md:text-3xl"}`}>
                  <bdi>{keep(tile.name)}</bdi>
                </span>
                {!tile.image && tile.years && (
                  <span className="mt-1 block text-sm text-white/80">
                    <bdi>{tile.years}</bdi>
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
