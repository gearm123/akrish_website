import type { Metadata } from "next";
import Image from "@/components/VersionedImage";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FeaturedTabs } from "@/components/FeaturedTabs";
import { Hero } from "@/components/Hero";
import { JsonLd } from "@/components/JsonLd";
import { SectionHeading } from "@/components/SectionHeading";
import { VideoCards } from "@/components/VideoCards";
import { InstallGuides } from "@/components/InstallGuides";
import { KitFinder, type FinderBrand } from "@/components/KitFinder";
import { getCategories, getKits } from "@/lib/catalog";
import { address, phoneHref } from "@/data/business";
import { versioned } from "@/lib/asset";
import { installVideo, social } from "@/data/site-media";
import { toEmbed } from "@/lib/embed";
import { homeTiles } from "@/data/home-tiles";
import { getFeaturedKits, homeMedia } from "@/lib/home";
import { tempImage } from "@/lib/temp";
import { fill, getDictionary, isLang, localePath, tr } from "@/lib/i18n";
import { getGuideVideo, getRealInstallCards, sameAs } from "@/lib/media";
import { absoluteUrl, buildMetadata, placeholderFor, siteLive, siteUrl } from "@/lib/seo";
import { getNavTree, toKitCards } from "@/lib/view";
import { keep } from "@/lib/keep";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  return buildMetadata({ lang, path: "/", title: t.meta.homeTitle, description: t.meta.homeDescription, image: "home" });
}

const section = "py-12 md:py-16";
const dark = `dark-texture bg-ink ${section}`;
const tile = "relative isolate flex min-h-[24rem] min-w-0 text-white md:h-[600px]";
const shade = "absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/55 to-black/10";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  const categories = await getCategories();
  const { kits } = await getFeaturedKits();
  const featured = await toKitCards(kits, lang);
  const tabs = categories
    .map((c) => ({ id: c.id, name: tr(c.name, lang), kits: featured.filter((k) => k.categoryId === c.id) }))
    .filter((tab) => tab.kits.length > 0);

  const customPhoto = homeMedia.custom ?? tempImage("custom") ?? placeholderFor("/images/banner.jpg");
  const bannerPhoto = placeholderFor("/images/guide.jpg");
  // The kit the "on the vehicle" tile shows; a sample goes away once the site is live.
  const canyon = (await getKits()).find((kit) => kit.designCode === "SAMPLE-002" && !(siteLive && kit.isSample));
  const preview = canyon && (await toKitCards([canyon], lang, { exact: true }))[0];
  const guides = t.guides.items.map((title, i) => ({
    title,
    steps: t.guides.steps[i],
    image: tempImage(`guide-${i + 1}`) ?? placeholderFor("/images/guide.jpg"),
    // The kit's own instructions cover fitting only, the first three.
    note: i < 3 ? t.guides.note : undefined,
  }));
  const guideVideo = getGuideVideo(lang);
  // A guide photo as the cover: nothing is fetched from YouTube before a click.
  const video = guideVideo ? { ...guideVideo, image: tempImage("guide-3") ?? placeholderFor("/images/guide.jpg") } : undefined;
  const realInstalls = getRealInstallCards(lang);
  const stockInstalls = realInstalls.some((card) => card.isStock);
  const profiles = sameAs();
  const logo = `${siteUrl}${versioned("/images/brand/akrish-logo-full.png")}`;

  // One entry per brand, with its models grouped by vehicle type.
  const finder = new Map<string, FinderBrand>();
  for (const category of await getNavTree(lang)) {
    for (const brand of category.brands) {
      const entry = finder.get(brand.name) ?? { name: brand.name, groups: [] };
      // A brand without listed models is chosen as a whole.
      const models = brand.models.length ? brand.models : [{ name: fill(t.listing.allModels, { name: brand.name }), href: brand.href, years: [] }];
      entry.groups.push({ name: category.name, models });
      finder.set(brand.name, entry);
    }
  }

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "Store", "@id": `${siteUrl}/#organization`, name: t.brand, url: siteUrl, description: t.meta.homeDescription, telephone: phoneHref.replace("tel:", ""), logo, image: logo, areaServed: { "@type": "Country", name: lang === "he" ? "ישראל" : "Israel" }, address: { "@type": "PostalAddress", streetAddress: tr(address.street, lang), addressLocality: tr(address.city, lang), postalCode: address.postalCode, addressCountry: address.country }, ...(profiles.length ? { sameAs: profiles } : {}) },
            { "@type": "WebSite", name: t.brand, url: absoluteUrl(lang, "/"), inLanguage: lang, publisher: { "@id": `${siteUrl}/#organization` } },
          ],
        }}
      />

      <Hero t={t} />

      <section className={`cut-corner ${dark} pt-8 md:pt-8`} aria-labelledby="why">
        <div className="wrap">
          <div className="mb-8 flex items-center gap-5">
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
          <ul className="no-scrollbar flex snap-x gap-4 overflow-x-auto md:grid md:grid-cols-4 md:overflow-visible">
            {homeTiles.map((item) => {
              const photo = homeMedia.categories[item.link] ?? tempImage(`category-${item.link}`) ?? placeholderFor("/images/vehicle.jpg");
              return (
                <li key={item.link} className="w-[68%] min-w-0 shrink-0 snap-start md:w-auto">
                  <Link href={localePath(lang, `/${item.link}`)} className="notch group relative block aspect-[3/4] overflow-hidden bg-[#111] text-white focus-visible:-outline-offset-4">
                    {photo && <Image src={photo} alt="" fill sizes="(min-width: 1520px) 343px, (min-width: 768px) 25vw, 68vw" className="object-cover transition-transform group-hover:scale-105 motion-reduce:transition-none" />}
                    <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                    <span className="absolute inset-x-0 bottom-0 p-4 pb-6 lg:p-5 lg:pb-7">
                      <span className="flex items-center justify-between gap-2">
                        <span className="min-w-0 font-heading text-2xl leading-tight font-black uppercase md:text-xl lg:text-2xl rtl:xl:text-[2rem]">{keep(tr(item.name, lang))}</span>
                        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-black">
                          <span className="size-2 -translate-x-0.5 -rotate-45 border-r-2 border-b-2 border-current rtl:translate-x-0.5 rtl:rotate-[135deg]" />
                        </span>
                      </span>
                      <span className="mt-1 block text-[0.8125rem] text-white/80">
                        <bdi>{tr(item.models, lang)}</bdi>
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section id="finder" className="dark-texture bg-ink py-12 md:py-[5.75rem]" aria-labelledby="finder-title">
        <div className="wrap">
          <SectionHeading id="finder-title" eyebrow={t.eyebrows.finder} title={t.finder.title} />
          <div className="-mt-4 mb-6 flex flex-wrap items-baseline justify-between gap-3">
            <p className="text-muted">{t.finder.intro}</p>
            <a href={social.whatsapp} target="_blank" rel="noopener noreferrer" className="tap label-caps border-b-2 border-accent py-1">
              {t.finder.unsure}
              <span className="sr-only"> ({t.media.newTab})</span>
            </a>
          </div>
          <KitFinder brands={[...finder.values()]} labels={t.finder} />
        </div>
      </section>

      <div className={`grid ${preview ? "md:grid-cols-2" : ""}`}>
        {preview && (
          <section className={`${tile} flex-col bg-ink`} aria-labelledby="preview">
            <div className="relative min-h-60 flex-1 bg-white">
              <Image src={preview.image.src} alt={preview.image.alt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-contain" />
            </div>
            <div className="dark-texture p-4 py-8 md:px-10">
              <h2 id="preview" className="text-3xl md:text-4xl">{t.preview.title}</h2>
              <p className="mt-3 max-w-xl text-white/80">{t.preview.text}</p>
              <Link href={preview.href} className="btn mt-5">{t.preview.cta}</Link>
              {/* The demo renders are drawn on a CC BY-SA photo, which has to be credited where it is shown. */}
              {preview.image.src.startsWith("/images/demo/") && <p dir="ltr" className="mt-3 text-xs text-muted rtl:text-right">Photo: Calreyn88, CC BY-SA 4.0, edited</p>}
            </div>
          </section>
        )}
        <section className={`${tile} items-end bg-[#111]`} aria-labelledby="custom">
          {customPhoto && <Image src={customPhoto} alt={homeMedia.custom ? t.custom.imageAlt : ""} fill sizes="(min-width: 768px) 50vw, 100vw" className="-z-20 object-cover" />}
          <div className={shade} />
          <div className="p-4 py-10 md:p-10">
            <h2 id="custom" className="text-3xl md:text-4xl">{t.custom.title}</h2>
            <p className="mt-3 max-w-xl text-white/80">{t.custom.text}</p>
            <a href={social.whatsapp} target="_blank" rel="noopener noreferrer" className="btn mt-5">
              {t.custom.cta}
              <span className="sr-only"> ({t.media.newTab})</span>
            </a>
          </div>
        </section>
      </div>

      {tabs.length > 0 && (
        <section className="light py-12 md:py-10" aria-labelledby="featured">
          <div className="wrap">
            <SectionHeading id="featured" eyebrow={t.eyebrows.featured} title={t.featured.title}>
              {/* The search page without a query lists every kit. */}
              <Link href={localePath(lang, "/search")} className="btn">{t.featured.all}</Link>
            </SectionHeading>
            <FeaturedTabs tabs={tabs} label={t.featured.tabs} labels={t.kit} />
          </div>
        </section>
      )}

      <div className="light">
        <section id="guides" className="pt-12 pb-10 md:pt-16" aria-labelledby="guides-title">
          <div className="wrap">
            <SectionHeading id="guides-title" eyebrow={t.eyebrows.guides} title={t.guides.title} />
            <InstallGuides guides={guides} close={t.guides.close} video={video} />
          </div>
        </section>

        {realInstalls.length > 0 && (
          <section className="pb-12 md:pb-16" aria-labelledby="real">
            <div className="wrap">
              <div className="border-t-2 border-paper pt-5">
                <VideoCards
                  cards={realInstalls}
                  layout="strip"
                  labelledBy="real"
                  labels={{ ...t.media, close: t.nav.close }}
                  heading={
                    <div>
                      <h2 id="real" className="text-2xl">{stockInstalls ? t.media.stockTitle : t.media.realTitle}</h2>
                      <p className="text-sm text-muted">{stockInstalls ? t.media.stockEyebrow : t.media.realEyebrow}</p>
                    </div>
                  }
                  action={
                    <a href={social.tiktok} target="_blank" rel="noopener noreferrer" className="btn py-2">
                      {t.follow.cta}
                      <span className="sr-only"> ({t.media.newTab})</span>
                    </a>
                  }
                />
              </div>
            </div>
          </section>
        )}
      </div>

      {toEmbed(installVideo) && (
        <section className="dark-texture relative flex flex-col bg-ink md:h-[550px] md:justify-center" aria-labelledby="apply">
          <div className="relative h-64 md:absolute md:inset-0 md:h-auto">
            {bannerPhoto && <Image src={bannerPhoto} alt="" fill sizes="100vw" className="object-cover" />}
          </div>
          <div className="wrap relative">
            <div className="py-8 md:max-w-md md:bg-ink/90 md:p-8">
              <h2 id="apply" className="text-3xl md:text-4xl">{t.installBanner.title}</h2>
              <p className="mt-3 text-white/80">{t.installBanner.text}</p>
              <a href={installVideo} target="_blank" rel="noopener noreferrer" className="btn mt-5">
                {t.installBanner.cta}
                <span className="sr-only"> ({t.media.newTab})</span>
              </a>
            </div>
          </div>
        </section>
      )}

      <section className="dark-texture flex bg-ink py-6 md:h-[125px] md:py-0" aria-labelledby="no-model">
        <div className="wrap flex flex-wrap items-center justify-between gap-4">
          <h2 id="no-model" className="text-2xl md:text-3xl">{t.noModel}</h2>
          <a data-wa-avoid href={social.whatsapp} target="_blank" rel="noopener noreferrer" className="btn">
            {t.media.chat}
            <span className="sr-only"> ({t.media.newTab})</span>
          </a>
        </div>
      </section>
    </>
  );
}
