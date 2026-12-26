import { content, loadContent } from "@/lib/content/store";
import type { Metadata } from "next";
import { Fragment } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EditLink } from "@/components/EditLink";
import { Fold } from "@/components/Fold";
import { InfoStrip } from "@/components/InfoStrip";
import { JsonLd } from "@/components/JsonLd";
import { KitConfigurator } from "@/components/KitConfigurator";
import { KitGrid } from "@/components/KitGrid";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { VideoPopup } from "@/components/VideoPopup";
import { formatYears, getKitDetails, getKits, getModels, getNeighbourKits, kitYears, getRelatedKits, isSet } from "@/lib/catalog";
import { fill, hasEnglish, isLang, localePath, tr } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionary";
import { versioned } from "@/lib/asset";
import { breadcrumbList } from "@/lib/jsonld";
import { lamed } from "@/lib/hebrew";
import { getGuideVideo } from "@/lib/media";
import { defaultCurrency } from "@/lib/price";
import { absoluteUrl, buildMetadata, siteUrl } from "@/lib/seo";
import { isPhoto } from "@/lib/picture-kind";
import { kitPicture } from "@/lib/pictures";
import { kitPhoto } from "@/lib/stock";
import { cardLabels, getColorOptions, getRelatedCards, quoteHref } from "@/lib/view";
import { keep } from "@/lib/keep";

const textures = ["white", "chrome", "holographic"];

const section = "mx-auto mt-16 max-w-[88.75rem]";
const subheading = "mt-10 mb-3 text-2xl";

/** A design's own name, without "decal set" and the vehicle: "להב", "Blade". */
const designName = (name: string) => name.replace(/^סט מדבקות | ל-.*$| decal set(?: for .*)?$/g, "");

async function load(params: PageProps<"/[lang]/kits/[slug]">["params"]) {
  await loadContent();
  const { lang, slug } = await params;
  const details = await getKitDetails(slug);
  if (!isLang(lang) || !details) notFound();
  return { lang, path: `/kits/${slug}`, ...details };
}

export async function generateStaticParams() {
  await loadContent();
  return (await getKits()).map((kit) => ({ slug: kit.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/kits/[slug]">): Promise<Metadata> {
  await loadContent();
  const { lang, path, kit } = await load(params);
  return buildMetadata({
    lang,
    path,
    title: tr(kit.seoTitle, lang),
    description: tr(kit.seoDescription, lang),
    english: hasEnglish(kit.name, kit.description, kit.seoTitle, kit.seoDescription),
    image: "kit",
    // Made-up kits are not for search engines.
    noindex: kit.isSample,
  });
}

export default async function KitPage({ params, searchParams }: PageProps<"/[lang]/kits/[slug]">) {
  await loadContent();
  const { lang, path, kit, model, brand, fits, years: pickable, category, materials, finishes, style } = await load(params);
  // The colour and coverage of a shared link.
  const query = await searchParams;
  const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);
  const initial = { color: one(query.color), coverage: one(query.coverage) };
  const t = getDictionary(lang);
  const guideVideo = getGuideVideo(lang);
  const name = tr(kit.name, lang);
  // A product for several brands, or a whole category, has neither; a brand without
  // listed models has no model page.
  const trail = brand && !kit.general ? [
    { name: tr(brand.name, lang), path: `/${category.slug}/${brand.slug}` },
    ...(!model || model.wholeBrand ? [] : [{ name: tr(model.name, lang), path: `/${category.slug}/${brand.slug}/${model.slug}` }]),
  ] : undefined;
  const vehicle = trail && { name: trail.map((c) => c.name).join(" "), path: trail[trail.length - 1].path };
  const years = formatYears({ years: kit.years ?? model?.years }, t.kit.present);
  const links = fits
    .filter((fit) => !fit.model.wholeBrand)
    .map((fit) => ({
      name: `${tr(fit.brand.name, lang)} ${tr(fit.model.name, lang)}`,
      path: `/${category.slug}/${fit.brand.slug}/${fit.model.slug}`,
      years: kit.years ? undefined : formatYears(fit.model, t.kit.present),
    }));
  const fitted: { name: string; path: string; years?: string }[] = links.length > 1 || !vehicle ? links : [vehicle];
  const quote = kit.price === undefined ? quoteHref(name, lang) : undefined;
  const dated = await getModels();
  const extras = (await getKits({}))
    .filter((extra) => kit.catalogId !== undefined && extra.addsTo?.includes(kit.catalogId))
    .map((extra) => ({
      slug: extra.slug,
      designCode: extra.designCode,
      catalogId: extra.catalogId,
      name: tr(extra.name, lang),
      href: localePath(lang, `/kits/${extra.slug}`),
      price: extra.price,
      material: extra.materialIds.length > 0,
      finish: extra.finishIds.length > 0,
      years: kitYears(extra, dated),
    }));
  const alt = fill(kit.isSample ? t.kit.sampleAlt : t.kit.imageAlt, { name });
  const installed = kit.installedPhotos.map((src, i) => ({
    src,
    alt: fill(kit.isSample ? t.product.sampleOnVehicle : t.product.onVehicle, { name: vehicle?.name ?? name, number: String(i + 1) }),
  }));
  // Before launch one temporary photo stands in for a sample kit's placeholder pictures.
  // Only a photo of this very model: the page is headed by its name.
  const photo = await kitPhoto(kit, { exact: true });
  const picture = photo?.src ?? kitPicture(kit);
  const drawn = [...new Set([kit.flatImage, ...kit.variants.map((v) => v.image)])].filter(Boolean);
  const demo = content().demoRenders[kit.designCode];
  const colors = await getColorOptions(kit, lang);
  const images = [...drawn, ...(kit.isSample ? [] : kit.installedPhotos)].map((src) => `${siteUrl}${versioned(src)}`);
  const availability = "https://schema.org/MadeToOrder";
  const facts = [
    { label: t.product.designCode, value: kit.doors?.map((o) => o.designCode).join(" / ") ?? kit.designCode },
    { label: t.filters.style, value: style && tr(style.name, lang) },
    { label: t.kit.versions, value: kit.versions?.join(" / ") },
  ].filter((fact) => fact.value);
  const crumbs = [
    { name: t.home, path: "/" },
    { name: tr(category.name, lang), path: `/${category.slug}` },
    ...(trail ?? []),
    { name, path },
  ];
  const related = await getRelatedCards(kit.slug, lang);
  const relatedSets = (await getRelatedKits(kit.slug)).some(isSet);
  const neighbours = await getNeighbourKits(kit.slug);
  // With only two designs both ways lead to the same one, so there is just "next".
  const pager = neighbours && [
    { kit: neighbours.previous, label: t.product.previousDesign, back: true },
    { kit: neighbours.next, label: t.product.nextDesign, back: false },
  ].filter((item) => !item.back || neighbours.previous.id !== neighbours.next.id);
  const about = vehicle
    ? fill(t.product.aboutTitle, { vehicle: lang === "he" ? lamed(vehicle.name) : vehicle.name })
    : tr(category.heading, lang);
  const list = (items: typeof materials) => items.map((item) => tr(item.name, lang)).join(", ");
  const customise = [
    kit.variants.length > 1 && t.product.customise.variants,
    t.product.customise.colorChange,
    t.product.customise.lettering,
    materials.length > 0 && fill(t.product.customise.material, { list: list(materials) }),
    finishes.length > 0 && fill(t.product.customise.finish, { list: list(finishes) }),
    t.product.customise.photos,
  ].filter((item) => typeof item === "string");
  const choices = (items: typeof materials) => items.map((item) => ({ id: item.id, name: tr(item.name, lang) }));

  return (
    <div className="light">
      {/* Wider than the other pages, so the picture can take over half the screen. */}
      <div className="w-full px-4 py-6 md:px-10 md:py-10 lg:px-[50px]">
        <JsonLd data={breadcrumbList(lang, crumbs)} />
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Product",
            name,
            description: tr(kit.description, lang),
            sku: kit.designCode,
            inLanguage: lang,
            ...(images.length ? { image: images } : {}),
            brand: { "@type": "Brand", name: t.brand },
            // No offer without a real price.
            ...(kit.price === undefined
              ? {}
              : {
                  offers: kit.doors
                    ? { "@type": "AggregateOffer", lowPrice: kit.doors[0].price, highPrice: kit.doors[1].price, offerCount: 2, availability, priceCurrency: defaultCurrency, url: absoluteUrl(lang, path) }
                    : {
                    "@type": "Offer",
                    availability,
                    price: kit.price,
                    priceCurrency: defaultCurrency,
                    url: absoluteUrl(lang, path),
                    priceSpecification: { "@type": "PriceSpecification", price: kit.price, priceCurrency: defaultCurrency, valueAddedTaxIncluded: true },
                  },
                }),
          }}
        />
        <div data-shared className="mb-6">
          <Breadcrumbs lang={lang} crumbs={crumbs} label={t.breadcrumbs} />
        </div>
        <KitConfigurator
          // Another kit's address starts afresh.
          key={kit.slug}
          kit={{ slug: kit.slug, designCode: kit.designCode, catalogId: kit.catalogId }}
          extras={extras}
          doors={kit.doors?.map(({ id, designCode, catalogId, price }) => ({ id, designCode, catalogId, price, label: t.product.doors[id] }))}
          initialDoor={one(query.doors)}
          variants={kit.variants}
          colors={colors}
          initial={initial}
          picture={photo || !kit.variants.length ? { src: picture, cover: Boolean(photo) || isPhoto(picture) } : undefined}
          alt={!photo && !drawn.length ? name : alt}
          quoteHref={quote}
          versions={kit.confirmVersion ? kit.versions : undefined}
          photos={kit.isSample ? [] : installed}
          frame={demo?.frame}
          doorsAddOn={demo?.doorsAddOn}
          materials={choices(materials).map((m) => ({ ...m, texture: textures.includes(m.id) ? `/images/materials/${m.id}.svg` : undefined }))}
          finishes={choices(finishes)}
          years={pickable}
          labels={{ ...t.product, year: t.filters.year, quantity: t.cart.quantity, increase: t.cart.increase, decrease: t.cart.decrease, close: t.nav.close }}
          heading={
            <>
              <h1 className="text-3xl md:text-5xl">{keep(name)}</h1>
              <EditLink product={kit.slug} className="mt-2 self-start" />
              {kit.isSample && <p className="label-caps me-2 mt-4 inline-block border-2 border-current px-3 py-1">{t.kit.sample}</p>}
              {kit.isCustomMade && <p className="label-caps mt-4 inline-block bg-paper px-3 py-1 text-ink">{t.kit.customMade}</p>}
            </>
          }
          lang={lang}
          price={kit.price}
          priceLabels={{ price: t.kit.price, vat: t.kit.vat, quote: t.kit.quote }}
          facts={
            <>
              <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                {facts.map((fact) => (
                  <div data-shared key={fact.label} className="flex gap-1.5">
                    <dt className="text-muted">{fact.label}:</dt>
                    <dd className="font-bold"><bdi>{fact.value}</bdi></dd>
                  </div>
                ))}
              </dl>
            </>
          }
          share={{ url: absoluteUrl(lang, path), title: name, labels: { ...t.product, newTab: t.media.newTab } }}
          pager={
            pager && (
              <nav aria-label={t.product.designs} className="mb-5 flex gap-2 border-b border-line pb-4">
                {pager.map((item) => (
                  <Link
                    key={item.label}
                    href={localePath(lang, `/kits/${item.kit.slug}`)}
                    aria-label={`${item.label}: ${tr(item.kit.name, lang)}`}
                    className="flex min-h-11 max-w-1/2 min-w-0 items-center gap-2 rounded-[3px] border border-line px-3 text-sm hover:border-paper"
                  >
                    {item.back && <span aria-hidden="true" className="rtl:-scale-x-100">←</span>}
                    <bdi className="truncate">{designName(tr(item.kit.name, lang))}</bdi>
                    {!item.back && <span aria-hidden="true" className="rtl:-scale-x-100">→</span>}
                  </Link>
                ))}
              </nav>
            )
          }
        >
          <div className="mt-6 border-t border-line">
            <Fold title={t.product.shippingTitle}>
              <p>{kit.price === undefined ? t.product.quotedSupply : t.product.supply}</p>
              <p className="mt-2">{t.product.shippingText}</p>
            </Fold>
            {/* Only a decal set has something to apply. */}
            {materials.length > 0 && (
              <>
                <Fold title={t.product.installTitle}>
                  <p>{t.product.installText}</p>
                  {guideVideo && (
                    <VideoPopup video={guideVideo} close={t.guides.close} className="tap mt-3 cursor-pointer font-bold underline">
                      {guideVideo.title}
                    </VideoPopup>
                  )}
                </Fold>
                <Fold title={t.materials.title}>
                  <dl className="space-y-2">
                    {materials.map((material) => (
                      <div key={material.id}>
                        <dt className="font-bold">{tr(material.name, lang)}</dt>
                        <dd className="text-muted">{t.materials.text[material.id as keyof typeof t.materials.text]}</dd>
                      </div>
                    ))}
                  </dl>
                </Fold>
              </>
            )}
          </div>
        </KitConfigurator>

        <div className="mx-auto mt-16 max-w-3xl border-t border-line pt-10">
          <h2 className="mb-3 text-2xl md:text-3xl">{keep(about)}</h2>
          <p data-shared>{tr(kit.description, lang)}</p>
          <h2 className={subheading}>{t.why.title}</h2>
          <div data-shared>
            <ul className="list-disc space-y-2 ps-5">
              {t.why.items.map((item) => (
                <li key={item.title}>
                  <strong>{item.title}:</strong> {item.text}
                </li>
              ))}
            </ul>
          </div>
          {(vehicle || links.length > 0) && (
            <>
              <h2 className={subheading}>{t.product.fits}</h2>
              <p data-shared>
                {fitted.map((link, i) => (
                  <Fragment key={link.path}>
                    {i > 0 && ", "}
                    <Link href={localePath(lang, link.path)} className="tap-text font-bold underline">
                      <bdi>{link.name}</bdi>
                    </Link>
                    {link.years && fitted.length > 1 && <bdi className="text-muted">{` (${link.years})`}</bdi>}
                  </Fragment>
                ))}
                {years && (
                  <>
                    {` · ${t.kit.years}: `}
                    <bdi>{years}</bdi>
                  </>
                )}
              </p>
              <p data-shared className="mt-2">{t.product.fitNote}</p>
            </>
          )}
          {/* Only a decal set is made to order in these ways. */}
          {materials.length > 0 && (
            <>
              <h2 className={subheading}>{t.product.customiseTitle}</h2>
              <div data-shared>
                <ul className="list-disc space-y-2 ps-5">
                  {customise.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
            </>
          )}
        </div>

        {related.length > 0 && (
          <section className={section}>
            <h2 className="mb-6 border-b border-paper pb-3 text-2xl">{relatedSets ? t.product.related : t.product.relatedProducts}</h2>
            <KitGrid kits={related} labels={cardLabels(lang)} row framed={false} />
          </section>
        )}

        <RecentlyViewed
          lang={lang}
          title={t.product.recent}
          slugs={(await getKits()).map((other) => other.slug)}
          current={{ slug: kit.slug, name: kit.name, image: picture }}
        />
      </div>

      <InfoStrip lang={lang} quoted={kit.price === undefined} />
    </div>
  );
}
