import Image from "next/image";
import Link from "next/link";

export type Tile = { name: string; href: string; image?: string; count?: string; years?: string };

/** Large links to brands or models. Without a photo of that very thing the tile stays plain. */
export function PhotoTiles({ title, items, compact = false }: { title: string; items: Tile[]; compact?: boolean }) {
  if (items.length === 0) return null;
  return (
    <section className="mb-12">
      <h2 className="mb-6 border-b border-paper pb-3 text-2xl">{title}</h2>
      <ul className={`grid grid-cols-2 gap-3 md:gap-5 ${compact ? "md:grid-cols-3 lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        {items.map((tile) => (
          <li key={tile.href}>
            <Link href={tile.href} className="notch dark-texture group relative isolate flex aspect-[4/3] h-full w-full items-end overflow-hidden bg-[#101014] text-white focus-visible:-outline-offset-4">
              {tile.image && (
                <>
                  <Image
                    src={tile.image}
                    alt=""
                    fill
                    sizes="(min-width: 1520px) 462px, (min-width: 1024px) 33vw, 50vw"
                    className="-z-20 object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                  />
                  <span aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-black/85 via-black/25 to-transparent" />
                </>
              )}
              <span className="block min-w-0 p-3 group-hover:underline md:p-5">
                {tile.count && <span className="label-caps mb-1 block text-[0.625rem] text-white/80">{tile.count}</span>}
                <span className={`font-heading block font-black uppercase leading-tight ${compact ? "text-lg md:text-2xl" : "text-xl md:text-3xl"}`}>
                  <bdi>{tile.name}</bdi>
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
