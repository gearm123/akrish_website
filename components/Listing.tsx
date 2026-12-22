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
    <div className="light">
      <div className="wrap py-10 md:py-14">
        <JsonLd data={breadcrumbList(lang, crumbs)} />
        <Breadcrumbs lang={lang} crumbs={crumbs} label={t.breadcrumbs} />
        <h1 className="mt-6 text-3xl md:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">{description}</p>

        {links && links.items.length > 0 && (
          <section className="mt-8">
            <h2 className="label-caps font-sans">{links.title}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {links.items.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="btn border-paper px-4 py-2">
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-10">
          <h2 className="mb-6 border-b border-paper pb-3 text-2xl">{t.listing.kits}</h2>
          {kits.length > 0 ? (
            <KitGrid kits={await toKitCards(kits, lang)} labels={t.kit} />
          ) : (
            <p className="notch bg-panel p-6">
              {t.listing.empty}{" "}
              <Link href={`${localePath(lang, "/")}#contact`} className="font-bold underline">{t.custom.cta}</Link>
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
