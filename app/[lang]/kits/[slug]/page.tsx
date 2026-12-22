import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { KitConfigurator } from "@/components/KitConfigurator";
import { KitGrid } from "@/components/KitGrid";
import { getKitDetails, getKits, getRelatedKits } from "@/lib/catalog";
import { fill, getDictionary, hasEnglish, isLang, localePath, tr } from "@/lib/i18n";
import { breadcrumbList } from "@/lib/jsonld";
import { defaultCurrency, formatPrice } from "@/lib/price";
import { absoluteUrl, buildMetadata, siteUrl } from "@/lib/seo";
import { kitImage, toKitCards } from "@/lib/view";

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
  });
}

export default async function KitPage({ params }: PageProps<"/[lang]/kits/[slug]">) {
  const { lang, path, kit, model, brand, category, materials, finishes, colors } = await load(params);
  const t = getDictionary(lang);
  const name = tr(kit.name, lang);
  // Products that are not made for a specific vehicle have no model or brand.
  const vehicle = model && brand && {
    name: `${tr(brand.name, lang)} ${tr(model.name, lang)}`,
    path: `/${category.slug}/${brand.slug}/${model.slug}`,
    crumbs: [
      { name: tr(brand.name, lang), path: `/${category.slug}/${brand.slug}` },
      { name: tr(model.name, lang), path: `/${category.slug}/${brand.slug}/${model.slug}` },
    ],
  };
  const crumbs = [
    { name: t.home, path: "/" },
    { name: tr(category.name, lang), path: `/${category.slug}` },
    ...(vehicle ? vehicle.crumbs : []),
    { name, path },
  ];
  const related = await toKitCards(await getRelatedKits(kit.slug), lang);
  const choices = (items: typeof materials) => items.map((item) => ({ id: item.id, name: tr(item.name, lang) }));

  return (
    <div className="light">
    <div className="wrap py-10 md:py-14">
        <JsonLd data={breadcrumbList(lang, crumbs)} />
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Product",
            name,
            description: tr(kit.description, lang),
            sku: kit.id,
            inLanguage: lang,
            image: `${siteUrl}${kitImage(colors[0].id)}`,
            brand: { "@type": "Brand", name: t.brand },
            offers: { "@type": "Offer", price: kit.price, priceCurrency: defaultCurrency, url: absoluteUrl(lang, path) },
          }}
        />
        <Breadcrumbs lang={lang} crumbs={crumbs} label={t.breadcrumbs} />
        <KitConfigurator
          name={name}
          colors={colors.map((c) => ({ id: c.id, name: tr(c.name, lang), hex: c.hex, image: kitImage(c.id) }))}
          materials={choices(materials)}
          finishes={choices(finishes)}
          extraImages={[
            { src: "/images/vehicle.jpg", alt: fill(t.product.onVehicle, { name }) },
            { src: "/images/banner.jpg", alt: fill(t.product.detail, { name }) },
          ]}
          labels={{ ...t.product, imageAlt: t.kit.imageAlt }}
          intro={
            <>
              <h1 className="text-3xl md:text-5xl">{name}</h1>
              {kit.isCustomMade && <p className="label-caps mt-4 inline-block bg-paper px-3 py-1 text-ink">{t.kit.customMade}</p>}
              <p className="mt-5 border-t border-line pt-5 text-3xl font-bold">
                <span className="sr-only">{t.kit.price}: </span>
                {formatPrice(kit.price, lang)}
              </p>
              <p className="mt-1 text-sm text-muted">{t.product.priceNote}</p>
              <p className="mt-4 text-muted">{tr(kit.description, lang)}</p>
            </>
          }
        >
          <p className="mt-3 text-sm font-bold">{t.product.supply}</p>
          {[
            { title: t.product.includesTitle, text: t.product.includesText },
            { title: t.product.installTitle, text: t.product.installText },
          ].map((section) => (
            <section key={section.title} className="mt-8 border-t border-line pt-5">
              <h2 className="label-caps font-sans">{section.title}</h2>
              <p className="mt-2">{section.text}</p>
            </section>
          ))}
          {vehicle && (
            <section className="mt-8 border-t border-line pt-5">
              <h2 className="label-caps font-sans">{t.product.fits}</h2>
              <p className="mt-2">
                <Link href={localePath(lang, vehicle.path)} className="font-bold underline">
                  <bdi>{vehicle.name}</bdi>
                </Link>
                {` · ${t.kit.years}: `}
                <bdi>{`${model.yearFrom}–${model.yearTo ?? t.kit.present}`}</bdi>
              </p>
            </section>
          )}
        </KitConfigurator>

        {related.length > 0 && (
          <section className="mt-16">
            <h2 className="mb-6 border-b border-paper pb-3 text-2xl">{t.product.related}</h2>
            <KitGrid kits={related} labels={t.kit} />
          </section>
        )}
      </div>
    </div>
  );
}
