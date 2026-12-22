import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FeaturedTabs } from "@/components/FeaturedTabs";
import { JsonLd } from "@/components/JsonLd";
import { KitFinder, type FinderBrand } from "@/components/KitFinder";
import { getCategories, getKits } from "@/lib/catalog";
import { fill, getDictionary, isLang, localePath, tr } from "@/lib/i18n";
import { absoluteUrl, buildMetadata, siteUrl } from "@/lib/seo";
import { getNavTree, toKitCards } from "@/lib/view";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  return buildMetadata({ lang, path: "/", title: t.meta.homeTitle, description: t.meta.homeDescription });
}

const section = "mx-auto max-w-7xl px-4 py-14";
const heading = "mb-6 text-2xl md:text-4xl";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  const categories = await getCategories();
  const featured = await toKitCards(await getKits({ featured: true }), lang);
  const tabs = categories
    .map((c) => ({ id: c.id, name: tr(c.name, lang), kits: featured.filter((k) => k.categoryId === c.id) }))
    .filter((tab) => tab.kits.length > 0);

  // One entry per brand, with its models from every vehicle type.
  const finder = new Map<string, FinderBrand>();
  for (const brand of (await getNavTree(lang)).flatMap((c) => c.brands)) {
    const entry = finder.get(brand.name) ?? { name: brand.name, models: [] };
    entry.models.push(...brand.models);
    finder.set(brand.name, entry);
  }

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "Organization", "@id": `${siteUrl}/#organization`, name: t.brand, url: siteUrl, description: t.meta.homeDescription },
            { "@type": "WebSite", name: t.brand, url: absoluteUrl(lang, "/"), inLanguage: lang, publisher: { "@id": `${siteUrl}/#organization` } },
          ],
        }}
      />

      <section className="relative isolate flex min-h-[28rem] items-end md:min-h-[36rem]">
        <Image src="/images/hero.jpg" alt={t.hero.imageAlt} fill preload sizes="100vw" className="-z-20 object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/70 to-ink/20" />
        <div className="mx-auto w-full max-w-7xl px-4 py-10">
          <h1 className="max-w-3xl text-4xl md:text-6xl">{t.hero.title}</h1>
          <p className="mt-4 max-w-xl text-lg">{t.hero.text}</p>
          <a href="#finder" className="mt-6 inline-block rounded bg-accent px-8 py-4 font-extrabold text-white">{t.hero.cta}</a>
        </div>
      </section>

      <section className={section} aria-labelledby="why">
        <h2 id="why" className={heading}>{t.why.title}</h2>
        <ul className="grid gap-4 md:grid-cols-3">
          {t.why.items.map((item) => (
            <li key={item.title} className="border-t-4 border-accent bg-panel p-6">
              <h3 className="text-xl">{item.title}</h3>
              <p className="mt-2 text-muted">{item.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={section} aria-labelledby="types">
        <h2 id="types" className={heading}>{t.shopByType}</h2>
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {categories.map((c) => (
            <li key={c.id} className="min-w-0">
              <Link href={localePath(lang, `/${c.slug}`)} className="group relative block aspect-[4/5] overflow-hidden rounded-lg">
                <Image src="/images/vehicle.jpg" alt="" fill sizes="(min-width: 1280px) 300px, (min-width: 1024px) 25vw, 50vw" className="object-cover transition-transform group-hover:scale-105 motion-reduce:transition-none" />
                <span className="absolute inset-x-0 bottom-0 bg-ink/85 p-3 font-extrabold">{tr(c.name, lang)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="finder" className="border-y border-line bg-panel" aria-labelledby="finder-title">
        <div className={section}>
          <h2 id="finder-title" className={heading}>{t.finder.title}</h2>
          <KitFinder brands={[...finder.values()]} labels={t.finder} />
        </div>
      </section>

      <section className={section} aria-labelledby="custom">
        <div className="grid overflow-hidden rounded-lg border border-line bg-panel md:grid-cols-2">
          <div className="relative aspect-[16/9] md:aspect-auto md:min-h-80">
            <Image src="/images/banner.jpg" alt={t.custom.imageAlt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="self-center p-8">
            <h2 id="custom" className="text-3xl md:text-4xl">{t.custom.title}</h2>
            <p className="mt-3 text-muted">{t.custom.text}</p>
            <a href="#contact" className="mt-6 inline-block rounded bg-accent px-6 py-3 font-extrabold text-white">{t.custom.cta}</a>
          </div>
        </div>
      </section>

      <section className={section} aria-labelledby="featured">
        <h2 id="featured" className={heading}>{t.featured.title}</h2>
        <FeaturedTabs tabs={tabs} label={t.featured.tabs} labels={t.kit} />
      </section>

      <section className={section} aria-labelledby="guides">
        <h2 id="guides" className={heading}>{t.guides.title}</h2>
        <ul className="grid gap-4 md:grid-cols-3">
          {t.guides.items.map((name) => (
            <li key={name}>
              <div className="relative aspect-video overflow-hidden rounded-lg">
                <Image src="/images/guide.jpg" alt={fill(t.guides.imageAlt, { name })} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
              </div>
              <h3 className="mt-3 text-lg">{name}</h3>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
