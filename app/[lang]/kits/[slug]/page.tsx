import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { KitConfigurator } from "@/components/KitConfigurator";
import { KitGrid } from "@/components/KitGrid";
import { finishAdditions, materialAdditions } from "@/data/price-additions";
import { formatYears, getKitDetails, getKits, getRelatedKits, modelYears } from "@/lib/catalog";
import { fill, getDictionary, hasEnglish, isLang, localePath, tr } from "@/lib/i18n";
import { crmMode } from "@/lib/crm";
import { breadcrumbList } from "@/lib/jsonld";
import { defaultCurrency } from "@/lib/price";
import { absoluteUrl, buildMetadata, siteUrl } from "@/lib/seo";
import { kitPhoto } from "@/lib/stock";
import { getColorOptions, toKitCards } from "@/lib/view";

const textures = ["white", "chrome", "holographic"];

async function load(params: PageProps<"/[lang]/kits/[slug]">["params"]) {
  const { lang, slug } = await params;
  const details = await getKitDetails(slug);
  if (!isLang(lang) || !details) notFound();
  return { lang, path: `/kits/${slug}`, ...details };
}

export async function generateStaticParams() {
  return (await getKits()).map((kit) => ({ slug: kit.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/kits/[slug]">): Promise<Metadata> {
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
  const { lang, path, kit, model, brand, category, materials, finishes, style } = await load(params);
  // The colour and coverage of a shared link.
  const query = await searchParams;
  const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);
  const initial = { color: one(query.color), coverage: one(query.coverage) };
  const t = getDictionary(lang);
  const name = tr(kit.name, lang);
  // Products that are not made for a specific vehicle have no model or brand, and a
  // brand without listed models has no model page.
  const trail = brand && model && [
    { name: tr(brand.name, lang), path: `/${category.slug}/${brand.slug}` },
    ...(model.wholeBrand ? [] : [{ name: tr(model.name, lang), path: `/${category.slug}/${brand.slug}/${model.slug}` }]),
  ];
  const vehicle = trail && { name: trail.map((c) => c.name).join(" "), path: trail[trail.length - 1].path };
  const years = model && formatYears(model, t.kit.present);
  const alt = fill(kit.isSample ? t.kit.sampleAlt : t.kit.imageAlt, { name });
  const installed = kit.installedPhotos.map((src, i) => ({
    src,
    alt: fill(kit.isSample ? t.product.sampleOnVehicle : t.product.onVehicle, { name: vehicle?.name ?? name, number: String(i + 1) }),
  }));
  // Before launch one temporary photo stands in for a sample kit's placeholder pictures.
  // Only a photo of this very model: the page is headed by its name.
  const photo = await kitPhoto(kit, { exact: true });
  const drawn = [...new Set([kit.flatImage, ...kit.variants.map((v) => v.image)])].filter(Boolean);
  // The demo renders are drawn on a CC BY-SA photo, which has to be credited where it is shown.
  const credit = drawn.some((src) => src.startsWith("/images/demo/")) ? "Photo: Calreyn88, CC BY-SA 4.0, edited" : undefined;
  const colors = await getColorOptions(kit, lang);
  const facts = [
    { label: t.product.designCode, value: kit.designCode },
    { label: t.filters.style, value: style && tr(style.name, lang) },
  ].filter((fact) => fact.value);
  const crumbs = [
    { name: t.home, path: "/" },
    { name: tr(category.name, lang), path: `/${category.slug}` },
    ...(trail ?? []),
    { name, path },
  ];
  const related = await toKitCards(await getRelatedKits(kit.slug, 3), lang, { exact: true });
  // The mock CRM quotes from the same file, so this page and the cart agree. A real CRM prices its own.
  const additions = crmMode() === "mock" ? { material: materialAdditions, finish: finishAdditions } : undefined;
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
            image: [...drawn, ...(kit.isSample ? [] : kit.installedPhotos)].map((src) => `${siteUrl}${src}`),
            brand: { "@type": "Brand", name: t.brand },
            // No offer without a real price.
            ...(kit.price === undefined ? {} : { offers: { "@type": "Offer", price: kit.price, priceCurrency: defaultCurrency, url: absoluteUrl(lang, path) } }),
          }}
        />
        <div className="mb-6">
          <Breadcrumbs lang={lang} crumbs={crumbs} label={t.breadcrumbs} />
        </div>
        <KitConfigurator
          // Another kit's address starts afresh.
          key={kit.slug}
          kit={{ slug: kit.slug, designCode: kit.designCode }}
          variants={kit.variants}
          colors={colors}
          initial={initial}
          picture={photo ? { src: photo.src, cover: true } : kit.variants.length ? undefined : { src: kit.flatImage }}
          alt={alt}
          photos={kit.isSample ? [] : installed}
          credit={credit}
          materials={choices(materials).map((m) => ({ ...m, texture: textures.includes(m.id) ? `/images/materials/${m.id}.svg` : undefined }))}
          finishes={choices(finishes)}
          years={model ? modelYears(model) : []}
          labels={{ ...t.product, year: t.filters.year, quantity: t.cart.quantity, increase: t.cart.increase, decrease: t.cart.decrease, close: t.nav.close }}
          heading={
            <>
              <h1 className="text-3xl md:text-5xl">{name}</h1>
              {kit.isSample && <p className="label-caps me-2 mt-4 inline-block border-2 border-current px-3 py-1">{t.kit.sample}</p>}
              {kit.isCustomMade && <p className="label-caps mt-4 inline-block bg-paper px-3 py-1 text-ink">{t.kit.customMade}</p>}
            </>
          }
          lang={lang}
          price={kit.price}
          additions={additions}
          priceLabels={{ price: t.kit.price, note: additions ? t.product.sampleAdditionsNote : t.product.priceNote, onRequest: t.kit.onRequest }}
          facts={
            <>
              <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                {facts.map((fact) => (
                  <div key={fact.label} className="flex gap-1.5">
                    <dt className="text-muted">{fact.label}:</dt>
                    <dd className="font-bold"><bdi>{fact.value}</bdi></dd>
                  </div>
                ))}
              </dl>
            </>
          }
        >
          <p className="mt-3 text-sm font-bold">{t.product.supply}</p>
          <p data-shared className="mt-6 text-muted">{tr(kit.description, lang)}</p>
          {/* Only a decal set has something to apply. */}
          {materials.length > 0 && (
            <section data-shared className="mt-8 border-t border-line pt-5">
              <h2 className="label-caps font-sans">{t.product.installTitle}</h2>
              <p className="mt-2">{t.product.installText}</p>
            </section>
          )}
          {materials.length > 0 && (
            <section data-shared className="mt-8 border-t border-line pt-5">
              <h2 className="label-caps font-sans">{t.materials.title}</h2>
              <dl className="mt-2 space-y-2">
                {materials.map((material) => (
                  <div key={material.id}>
                    <dt className="font-bold">{tr(material.name, lang)}</dt>
                    <dd className="text-muted">{t.materials.text[material.id as keyof typeof t.materials.text]}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          {vehicle && (
            <section className="mt-8 border-t border-line pt-5">
              <h2 className="label-caps font-sans">{t.product.fits}</h2>
              <p className="mt-2">
                <Link href={localePath(lang, vehicle.path)} className="font-bold underline">
                  <bdi>{vehicle.name}</bdi>
                </Link>
                {years && (
                  <>
                    {` · ${t.kit.years}: `}
                    <bdi>{years}</bdi>
                  </>
                )}
              </p>
            </section>
          )}
        </KitConfigurator>

        {related.length > 0 && (
          <section className="mx-auto mt-16 max-w-[88.75rem]">
            <h2 className="mb-6 border-b border-paper pb-3 text-2xl">{t.product.related}</h2>
            <KitGrid kits={related} labels={t.kit} />
          </section>
        )}
      </div>
    </div>
  );
}
