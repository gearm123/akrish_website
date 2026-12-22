import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FeaturedTabs } from "@/components/FeaturedTabs";
import { HeroVideo } from "@/components/HeroVideo";
import { JsonLd } from "@/components/JsonLd";
import { SectionHeading } from "@/components/SectionHeading";
import { VideoCards } from "@/components/VideoCards";
import { KitFinder, type FinderBrand } from "@/components/KitFinder";
import { getCategories, getKits } from "@/lib/catalog";
import { getDictionary, isLang, localePath, tr } from "@/lib/i18n";
import { getHeroVideo, getInstallCards, getRealInstallCards, sameAs } from "@/lib/media";
import { absoluteUrl, buildMetadata, siteUrl } from "@/lib/seo";
import { getNavTree, toKitCards } from "@/lib/view";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  return buildMetadata({ lang, path: "/", title: t.meta.homeTitle, description: t.meta.homeDescription });
}

const section = "py-12 md:py-20";
const tile = "relative isolate flex min-h-[24rem] items-end text-white md:min-h-[37rem]";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  const categories = await getCategories();
  const featured = await toKitCards(await getKits({ featured: true }), lang);
  const tabs = categories
    .map((c) => ({ id: c.id, name: tr(c.name, lang), kits: featured.filter((k) => k.categoryId === c.id) }))
    .filter((tab) => tab.kits.length > 0);

  const video = getHeroVideo();
  const installs = await getInstallCards(lang);
  const realInstalls = getRealInstallCards(lang);
  const profiles = sameAs();

  // One entry per brand, with its models from every vehicle type.
  const finder = new Map<string, FinderBrand>();
  for (const brand of (await getNavTree(lang)).flatMap((c) => c.brands).filter((b) => b.models.length > 0)) {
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
            { "@type": "Organization", "@id": `${siteUrl}/#organization`, name: t.brand, url: siteUrl, description: t.meta.homeDescription, ...(profiles.length ? { sameAs: profiles } : {}) },
            { "@type": "WebSite", name: t.brand, url: absoluteUrl(lang, "/"), inLanguage: lang, publisher: { "@id": `${siteUrl}/#organization` } },
          ],
        }}
      />

      <section data-hero className="relative isolate -mt-(--header-h) flex min-h-[clamp(27rem,56svh,36rem)] items-end xl:min-h-[clamp(34rem,68svh,48rem)]">
        <Image src={video?.poster || "/images/hero.jpg"} alt={t.hero.imageAlt} fill preload sizes="100vw" className="-z-20 object-cover" />
        {video && <HeroVideo mp4={video.mp4} webm={video.webm} labels={t.media} />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/45 to-black/45" />
        <div className="wrap pb-8 pt-[calc(var(--header-h)+2rem)] md:pb-12">
          <h1 className="max-w-5xl text-4xl md:text-6xl xl:text-[5rem] xl:leading-none">{t.hero.title}</h1>
          <p className="mt-4 max-w-2xl text-lg md:text-[1.375rem]">{t.hero.text}</p>
          <a href="#finder" className="btn mt-7">{t.hero.cta}</a>
        </div>
      </section>

      <section className={section} aria-labelledby="why">
        <div className="wrap">
          <div className="mb-10 flex items-center gap-5">
            <h2 id="why" className="label-caps font-sans">{t.why.title}</h2>
            <span aria-hidden="true" className="h-px flex-1 bg-line" />
          </div>
          <ol className="grid divide-y divide-line md:grid-cols-3 md:divide-x md:divide-y-0">
            {t.why.items.map((item, i) => {
              const [first, ...rest] = item.title.split(" ");
              return (
                <li key={item.title} className="py-7 first:pt-0 last:pb-0 md:px-10 md:py-0 md:first:ps-0 md:last:pe-0">
                  <p aria-hidden="true" className="text-[0.9375rem] font-black tracking-widest text-accent">{`0${i + 1}`}</p>
                  <h3 className="mt-3 text-3xl xl:text-4xl">
                    {first} {rest.length > 0 && <span className="outlined block">{rest.join(" ")}</span>}
                  </h3>
                  <p className="mt-3 text-muted">{item.text}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className={`light ${section}`} aria-labelledby="types">
        <div className="wrap">
          <SectionHeading id="types" eyebrow={t.eyebrows.types} title={t.shopByType} />
          <ul className="flex snap-x gap-3 overflow-x-auto md:grid md:grid-cols-4 md:overflow-visible">
            {categories.map((c) => (
              <li key={c.id} className="w-[68%] min-w-0 shrink-0 snap-start md:w-auto">
                <Link href={localePath(lang, `/${c.slug}`)} className="notch group relative block aspect-[3/4] overflow-hidden text-white focus-visible:-outline-offset-4">
                  <Image src="/images/vehicle.jpg" alt="" fill sizes="(min-width: 1440px) 331px, (min-width: 768px) 25vw, 68vw" className="object-cover transition-transform group-hover:scale-105 motion-reduce:transition-none" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                  <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 pb-6">
                    <span className="min-w-0 font-heading text-xl font-black uppercase leading-tight lg:text-2xl">{tr(c.name, lang)}</span>
                    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-black">
                      <span className="size-2 -translate-x-0.5 -rotate-45 border-b-2 border-r-2 border-current rtl:translate-x-0.5 rtl:rotate-[135deg]" />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="finder" className={section} aria-labelledby="finder-title">
        <div className="wrap">
          <SectionHeading id="finder-title" eyebrow={t.eyebrows.finder} title={t.finder.title} />
          <KitFinder brands={[...finder.values()]} labels={t.finder} />
        </div>
      </section>

      <div className="grid md:grid-cols-2">
        <section className={tile} aria-labelledby="custom">
          <Image src="/images/banner.jpg" alt={t.custom.imageAlt} fill sizes="(min-width: 768px) 50vw, 100vw" className="-z-20 object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/55 to-black/25" />
          <div className="p-4 py-10 md:p-10">
            <h2 id="custom" className="text-3xl md:text-4xl">{t.custom.title}</h2>
            <p className="mt-3 max-w-xl text-white/80">{t.custom.text}</p>
            <a href="#contact" className="btn mt-6">{t.custom.cta}</a>
          </div>
        </section>
        <section className={tile} aria-labelledby="three-d">
          <Image src="/images/guide.jpg" alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="-z-20 object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/55 to-black/25" />
          <div className="p-4 py-10 md:p-10">
            <p className="label-caps mb-3 inline-block border-2 border-current px-3 py-1">{t.threeD.soon}</p>
            <h2 id="three-d" className="text-3xl md:text-4xl">{t.threeD.title}</h2>
            <p className="mt-3 max-w-xl text-white/80">{t.threeD.text}</p>
          </div>
        </section>
      </div>

      <div className="light">
        <section className={section} aria-labelledby="featured">
          <div className="wrap">
            <SectionHeading id="featured" eyebrow={t.eyebrows.featured} title={t.featured.title}>
              {/* The search page without a query lists every kit. */}
              <Link href={localePath(lang, "/search")} className="btn">{t.featured.all}</Link>
            </SectionHeading>
            <FeaturedTabs tabs={tabs} label={t.featured.tabs} labels={t.kit} />
          </div>
        </section>

        {installs.length > 0 && (
          <section className="pb-12 md:pb-20" aria-labelledby="guides">
            <div className="wrap">
              <SectionHeading id="guides" eyebrow={t.eyebrows.guides} title={t.guides.title} />
              <VideoCards cards={installs} layout="grid" labelledBy="guides" labels={t.media} />
            </div>
          </section>
        )}

        {realInstalls.length > 0 && (
          <section className="pb-12 md:pb-20" aria-labelledby="real">
            <div className="wrap">
              <SectionHeading id="real" eyebrow={t.media.realEyebrow} title={t.media.realTitle} />
              <VideoCards cards={realInstalls} layout="strip" labelledBy="real" labels={t.media} />
            </div>
          </section>
        )}
      </div>
    </>
  );
}
