import Image from "@/components/VersionedImage";
import Link from "next/link";
import { getRecentWork } from "@/lib/home";
import { fill } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionary";
import type { Lang } from "@/lib/types";
import { SectionHeading } from "./SectionHeading";

/** Not on the home page for now: kept for when there are photos of the business's own work. */
export function RecentWork({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const work = getRecentWork(lang);
  const inspiration = work.some((item) => item.isStock);
  return (
    <section className="light py-12 md:py-16" aria-labelledby="work">
      <div className="wrap">
        <SectionHeading id="work" eyebrow={inspiration ? t.work.stockEyebrow : t.work.eyebrow} title={inspiration ? t.work.stockTitle : t.work.title} />
        <ul className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
          {work.map((item) => (
            <li key={item.n}>
              <Link href={item.href} className="notch group relative block aspect-[4/3] overflow-hidden bg-[#111] text-white focus-visible:-outline-offset-4">
                {item.src && <Image src={item.src} alt={item.isStock || item.isPlaceholder ? "" : fill(t.work.alt, { vehicle: item.vehicle })} fill sizes="(min-width: 1520px) 343px, (min-width: 1024px) 25vw, 50vw" className="object-cover transition-transform group-hover:scale-105 motion-reduce:transition-none" />}
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-3 pt-12 pb-6 font-heading text-sm font-black md:p-4 md:pb-6 md:text-lg">
                  <bdi>{item.vehicle}</bdi>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
