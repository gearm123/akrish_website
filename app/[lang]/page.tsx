import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FeaturedTabs } from "@/components/FeaturedTabs";
import { Hero } from "@/components/Hero";
import { JsonLd } from "@/components/JsonLd";
import { SectionHeading } from "@/components/SectionHeading";
import { VideoCards } from "@/components/VideoCards";
import { KitFinder, type FinderBrand } from "@/components/KitFinder";
import { getCategories, getKits } from "@/lib/catalog";
import { finishes, materials } from "@/data/options";
import { social } from "@/data/site-media";
import { getRecentWork, homeMedia } from "@/lib/home";
import { fill, getDictionary, isLang, localePath, tr } from "@/lib/i18n";
import { getInstallCards, getRealInstallCards, sameAs } from "@/lib/media";
import { absoluteUrl, buildMetadata, placeholderFor, siteLive, siteUrl } from "@/lib/seo";
import { getNavTree, toKitCards } from "@/lib/view";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  return buildMetadata({ lang, path: "/", title: t.meta.homeTitle, description: t.meta.homeDescription });
}

const section = "py-12 md:py-20";
const tile = "relative isolate flex min-h-[24rem] items-end bg-[#111] text-white md:min-h-[37rem]";
const shade = "absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/55 to-black/25";
const stripes: Record<string, string> = {
  white: "bg-white",
  chrome: "bg-linear-to-r from-slate-500 via-white to-slate-400",
  holographic: "bg-linear-to-r from-cyan-300 via-fuchsia-400 to-yellow-300",
};

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  const categories = await getCategories();
  // Real kits once there are any. Before launch the featured samples stand in.
  const real = (await getKits({ sort: "newest" })).filter((kit) => !kit.isSample).slice(0, 12);
  const featured = await toKitCards(real.length || siteLive ? real : await getKits({ featured: true }), lang);
  const tabs = categories
    .map((c) => ({ id: c.id, name: tr(c.name, lang), kits: featured.filter((k) => k.categoryId === c.id) }))
    .filter((tab) => tab.kits.length > 0);

  const work = getRecentWork(lang);
  const hologram = homeMedia.work[7] ?? placeholderFor("/images/vehicle.jpg");
  const customPhoto = homeMedia.custom ?? placeholderFor("/images/banner.jpg");
  const threeDPhoto = homeMedia.threeD ?? placeholderFor("/images/guide.jpg");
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

      <Hero t={t} />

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
            {categories.map((c) => {
              const photo = homeMedia.categories[c.slug] ?? placeholderFor("/images/vehicle.jpg");
              return (
                <li key={c.id} className="w-[68%] min-w-0 shrink-0 snap-start md:w-auto">
                  <Link href={localePath(lang, `/${c.slug}`)} className="notch group relative block aspect-[3/4] overflow-hidden bg-[#111] text-white focus-visible:-outline-offset-4">
                    {photo && <Image src={photo} alt="" fill sizes="(min-width: 1440px) 331px, (min-width: 768px) 25vw, 68vw" className="object-cover transition-transform group-hover:scale-105 motion-reduce:transition-none" />}
                    <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                    <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 pb-6">
                      <span className="min-w-0 font-heading text-xl font-black uppercase leading-tight lg:text-2xl">{tr(c.name, lang)}</span>
                      <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-black">
                        <span className="size-2 -translate-x-0.5 -rotate-45 border-b-2 border-r-2 border-current rtl:translate-x-0.5 rtl:rotate-[135deg]" />
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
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
          {customPhoto && <Image src={customPhoto} alt={homeMedia.custom ? t.custom.imageAlt : ""} fill sizes="(min-width: 768px) 50vw, 100vw" className="-z-20 object-cover" />}
          <div className={shade} />
          <div className="p-4 py-10 md:p-10">
            <h2 id="custom" className="text-3xl md:text-4xl">{t.custom.title}</h2>
            <p className="mt-3 max-w-xl text-white/80">{t.custom.text}</p>
            <a href={social.whatsapp} target="_blank" rel="noopener noreferrer" className="btn mt-6">
              {t.custom.cta}
              <span className="sr-only"> ({t.media.newTab})</span>
            </a>
          </div>
        </section>
        <section className={tile} aria-labelledby="three-d">
          {threeDPhoto && <Image src={threeDPhoto} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="-z-20 object-cover" />}
          <div className={shade} />
          <div className="p-4 py-10 md:p-10">
            <p className="label-caps mb-3 inline-block border-2 border-current px-3 py-1">{t.threeD.soon}</p>
            <h2 id="three-d" className="text-3xl md:text-4xl">{t.threeD.title}</h2>
            <p className="mt-3 max-w-xl text-white/80">{t.threeD.text}</p>
          </div>
        </section>
      </div>

      {tabs.length > 0 && (
        <section className={`light ${section}`} aria-labelledby="featured">
          <div className="wrap">
            <SectionHeading id="featured" eyebrow={t.eyebrows.featured} title={t.featured.title}>
              {/* The search page without a query lists every kit. */}
              <Link href={localePath(lang, "/search")} className="btn">{t.featured.all}</Link>
            </SectionHeading>
            <FeaturedTabs tabs={tabs} label={t.featured.tabs} labels={t.kit} />
          </div>
        </section>
      )}

      <section className={`border-y border-line bg-panel ${section}`} aria-labelledby="materials">
        <div className="wrap">
          <SectionHeading id="materials" eyebrow={t.materials.eyebrow} title={t.materials.title} />
          <ul className="grid items-start gap-4 md:grid-cols-3">
            {materials.map((material) => (
              <li key={material.id} className="notch flex flex-col bg-ink">
                <span aria-hidden="true" className={`block h-2 ${stripes[material.id]}`} />
                {material.id === "holographic" && hologram && (
                  <span className="relative block aspect-[4/3]">
                    <Image src={hologram} alt={homeMedia.work[7] ? t.materials.hologramAlt : ""} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
                  </span>
                )}
                <div className="p-6 pb-10">
                  <h3 className="text-3xl">{tr(material.name, lang)}</h3>
                  <p className="mt-3 text-muted">{t.materials.text[material.id as keyof typeof t.materials.text]}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <h3 className="label-caps font-sans">{t.kit.finishes}</h3>
            <ul className="flex flex-wrap gap-2">
              {finishes.map((finish) => (
                <li key={finish.id} className="border border-field px-3 py-1.5 text-sm">{tr(finish.name, lang)}</li>
              ))}
            </ul>
          </div>
          <p className="mt-6 font-bold">{t.product.supply}</p>
        </div>
      </section>

      <section className={`light ${section}`} aria-labelledby="work">
        <div className="wrap">
          <SectionHeading id="work" eyebrow={t.work.eyebrow} title={t.work.title} />
          <ul className="grid gap-4 sm:grid-cols-2">
            {work.map((item) => (
              <li key={item.vehicle}>
                <Link href={item.href} className="notch group relative block aspect-[4/3] overflow-hidden bg-[#111] text-white focus-visible:-outline-offset-4">
                  {item.src && <Image src={item.src} alt={item.isPlaceholder ? "" : fill(t.work.alt, { vehicle: item.vehicle })} fill sizes="(min-width: 1440px) 672px, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform group-hover:scale-105 motion-reduce:transition-none" />}
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-4 pt-16 pb-6 font-heading text-xl font-black md:text-2xl">
                    <bdi>{item.vehicle}</bdi>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="light">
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
              <SectionHeading id="real" eyebrow={t.media.realEyebrow} title={t.media.realTitle}>
                <a href={social.tiktok} target="_blank" rel="noopener noreferrer" className="btn">
                  {t.follow.cta}
                  <span className="sr-only"> ({t.media.newTab})</span>
                </a>
              </SectionHeading>
              <VideoCards cards={realInstalls} layout="strip" labelledBy="real" labels={t.media} />
            </div>
          </section>
        )}
      </div>
    </>
  );
}
