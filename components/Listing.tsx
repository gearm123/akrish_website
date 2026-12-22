import Link from "next/link";
import { getDictionary, localePath } from "@/lib/i18n";
import { breadcrumbList, type Crumb } from "@/lib/jsonld";
import type { Kit, Lang } from "@/lib/types";
import { toKitCards } from "@/lib/view";
import { Breadcrumbs } from "./Breadcrumbs";
import { JsonLd } from "./JsonLd";
import { KitGrid } from "./KitGrid";

type Props = {
  lang: Lang;
  title: string;
  description: string;
  crumbs: Crumb[];
  links?: { title: string; items: { name: string; href: string }[] };
  kits: Kit[];
};

/** Shared layout of the category, brand and model pages. */
export async function Listing({ lang, title, description, crumbs, links, kits }: Props) {
  const t = getDictionary(lang);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <JsonLd data={breadcrumbList(lang, crumbs)} />
      <Breadcrumbs lang={lang} crumbs={crumbs} label={t.breadcrumbs} />
      <h1 className="mt-4 text-3xl md:text-5xl">{title}</h1>
      <p className="mt-3 max-w-2xl text-muted">{description}</p>

      {links && links.items.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl">{links.title}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {links.items.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="block rounded-full border border-field px-4 py-2 font-bold hover:border-paper">
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <h2 className="mb-4 text-xl">{t.listing.kits}</h2>
        {kits.length > 0 ? (
          <KitGrid kits={await toKitCards(kits, lang)} labels={t.kit} />
        ) : (
          <p className="rounded-lg border border-line bg-panel p-6">
            {t.listing.empty}{" "}
            <Link href={`${localePath(lang, "/")}#contact`} className="font-bold underline">{t.custom.cta}</Link>
          </p>
        )}
      </section>
    </div>
  );
}
