import Image from "@/components/VersionedImage";
import Link from "next/link";
import { keep } from "@/lib/keep";
import { isDrawing } from "@/lib/picture-kind";

/** `drawn` is a picture on white (a design, or a drawing of the vehicle type), shown whole with the name under it. */
export type Tile = { name: string; href: string; image: string; drawn?: boolean; count?: string };

/** Large links to brands or models, each with a picture, all equally high. */
export function PhotoTiles({ title, items, compact = false }: { title: string; items: Tile[]; compact?: boolean }) {
  if (items.length === 0) return null;
  // A drawn design shares the tile with the name, so those grids are taller still.
  const shape = items.some((t) => t.drawn && !isDrawing(t.image)) ? "aspect-square lg:aspect-[6/5]" : "aspect-[4/3]";
  const sizes = compact ? "(min-width: 1520px) 340px, (min-width: 1024px) 23vw, (min-width: 768px) 31vw, 45vw" : "(min-width: 1520px) 462px, (min-width: 1024px) 31vw, 45vw";
  return (
    <section className="mb-12">
      <h2 className="mb-6 border-b border-paper pb-3 text-2xl">{keep(title)}</h2>
      <ul className={`grid auto-rows-fr grid-cols-2 gap-3 md:gap-5 ${compact ? "md:grid-cols-3 lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        {items.map((tile) => (
          <li key={tile.href}>
            <Link href={tile.href} className={`notch group relative isolate flex h-full w-full flex-col justify-end overflow-hidden focus-visible:-outline-offset-4 ${tile.drawn ? "bg-panel text-paper" : "bg-[#101014] text-white"} ${shape}`}>
              {/* A photo lies under the words; a drawn picture has its own white area above them. */}
              <span className={tile.drawn ? "relative min-h-0 flex-1 bg-white" : "absolute inset-0 -z-20"}>
                <Image
                  src={tile.image}
                  alt=""
                  fill
                  sizes={sizes}
                  quality={60}
                  className={`transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none ${tile.drawn ? "object-contain" : "object-cover"}`}
                />
                {!tile.drawn && <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 via-35% to-transparent to-60%" />}
              </span>
              <span className="relative block min-w-0 p-3 group-hover:underline md:px-5">
                {tile.count && <span className="label-caps mb-1 block text-xs lg:text-[0.625rem] opacity-80">{tile.count}</span>}
                <span className={`font-heading block font-black uppercase leading-tight ${compact ? "text-base md:text-2xl" : "text-lg md:text-3xl"}`}>
                  <bdi>{keep(tile.name)}</bdi>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
