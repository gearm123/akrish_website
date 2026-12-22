import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { getKitDetails, getKits } from "@/lib/catalog";
import { fill, getDictionary, hasEnglish, isLang, tr } from "@/lib/i18n";
import { breadcrumbList } from "@/lib/jsonld";
import { defaultCurrency, formatPrice } from "@/lib/price";
import { absoluteUrl, buildMetadata, siteUrl } from "@/lib/seo";
import { kitImage } from "@/lib/view";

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
  const modelPath = `/${category.slug}/${brand.slug}/${model.slug}`;
  const crumbs = [
    { name: t.home, path: "/" },
    { name: tr(category.name, lang), path: `/${category.slug}` },
    { name: tr(brand.name, lang), path: `/${category.slug}/${brand.slug}` },
    { name: tr(model.name, lang), path: modelPath },
    { name, path },
  ];
  const lists = [
    { title: t.kit.colors, items: colors },
    { title: t.kit.materials, items: materials },
    { title: t.kit.finishes, items: finishes },
  ];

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
        <div className="mt-6 grid gap-8 md:grid-cols-2">
          <div className="notch relative aspect-[4/3] self-start overflow-hidden bg-panel">
            <Image
              src={kitImage(colors[0].id)}
              alt={fill(t.kit.imageAlt, { name, color: tr(colors[0].name, lang) })}
              fill
              loading="eager"
              sizes="(min-width: 1440px) 664px, (min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-3xl md:text-5xl">{name}</h1>
            {kit.isCustomMade && <p className="label-caps mt-4 inline-block bg-paper px-3 py-1 text-ink">{t.kit.customMade}</p>}
            <p className="mt-5 border-t border-line pt-5 text-3xl font-bold">
              <span className="sr-only">{t.kit.price}: </span>
              {formatPrice(kit.price, lang)}
            </p>
            <p className="mt-4 text-muted">{tr(kit.description, lang)}</p>
            <p className="mt-4">
              {t.kit.years}: <bdi>{`${model.yearFrom}–${model.yearTo ?? t.kit.present}`}</bdi>
            </p>
            {lists.map((list) => (
              <section key={list.title} className="mt-6">
                <h2 className="label-caps font-sans">{list.title}</h2>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {list.items.map((item) => (
                    <li key={item.id} className="rounded-[3px] border border-field px-3 py-1">{tr(item.name, lang)}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
