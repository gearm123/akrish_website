import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Listing } from "@/components/Listing";
import { formatYears, getBrands, getCategories, getCategory, getKits, getModels } from "@/lib/catalog";
import { fill, getDictionary, hasEnglish, isLang, localePath, realKitCount, tr } from "@/lib/i18n";
import { canonicalPath, parseQuery, type SearchParams } from "@/lib/listing";
import { buildMetadata } from "@/lib/seo";
import { fitDescription, pageTitle } from "@/lib/seo-text";
import { modelPhoto } from "@/lib/stock";
import { tempImage } from "@/lib/temp";

async function load(params: PageProps<"/[lang]/[category]/[brand]">["params"]) {
  const { lang, category: categorySlug, brand: brandSlug } = await params;
  const category = await getCategory(categorySlug);
  const brand = category && (await getBrands(category.id)).find((b) => b.slug === brandSlug);
  if (!isLang(lang) || !category || !brand) notFound();

  const t = getDictionary(lang);
  const names = { brand: tr(brand.name, lang), kind: category.kind ? tr(category.kind, lang) : "" };
  const title = fill(t.listing.brandHeading, names);
  return {
    lang,
    category,
    brand,
    t,
    path: `/${category.slug}/${brand.slug}`,
    title,
    description: fitDescription(fill(t.listing.brandDescription, names), ...t.listing.descriptionExtras),
    intro: fill(brand.alias ? t.listing.brandIntroAlias : t.listing.brandIntro, { ...names, alias: brand.alias ?? "" }),
    kits: await getKits({ categoryId: category.id, brandId: brand.id }),
  };
}

export async function generateStaticParams() {
  const all = await Promise.all(
    (await getCategories()).map(async (c) => (await getBrands(c.id)).map((b) => ({ category: c.slug, brand: b.slug }))),
  );
  return all.flat();
}

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/[category]/[brand]">): Promise<Metadata> {
  const { lang, category, brand, path, title, description, kits } = await load(params);
  const query = await parseQuery(searchParams as SearchParams);
  const page = query.page > 1 ? ` (${getDictionary(lang).listing.page.replace("{page}", String(query.page))})` : "";
  return buildMetadata({
    lang,
    path: canonicalPath(path, query),
    title: pageTitle(title + page),
    image: "brand",
    description,
    english: hasEnglish(category.name, brand.name, brand.description),
    noindex: !kits.some((kit) => !kit.isSample),
  });
}

export default async function BrandPage({ params, searchParams }: PageProps<"/[lang]/[category]/[brand]">) {
  const { lang, category, brand, t, path, title, intro, kits } = await load(params);
  const others = (await getBrands(category.id)).filter((b) => b.id !== brand.id);
  const models = await getModels({ categoryId: category.id, brandId: brand.id });

  return (
    <Listing
      lang={lang}
      title={title}
      description={intro}
      crumbs={[
        { name: t.home, path: "/" },
        { name: tr(category.name, lang), path: `/${category.slug}` },
        { name: tr(brand.name, lang), path },
      ]}
      banner={tempImage(`brand-${category.slug}-${brand.slug}`)}
      tiles={{
        title: t.listing.models,
        compact: true,
        items: models.map((m) => ({
          name: tr(m.name, lang),
          href: localePath(lang, `${path}/${m.slug}`),
          image: modelPhoto(m.id),
          years: formatYears(m, t.kit.present),
          count: realKitCount(kits.filter((kit) => kit.modelId === m.id), lang),
        })),
      }}
      subject={{ name: tr(brand.name, lang) }}
      path={path}
      scope={{ categoryId: category.id, brandId: brand.id }}
      query={await parseQuery(searchParams)}
      links={[
        { title: t.listing.moreBrands, links: others.map((b) => ({ name: tr(b.name, lang), href: localePath(lang, `/${category.slug}/${b.slug}`) })) },
        { title: t.listing.upLinks, links: [{ name: tr(category.heading, lang), href: localePath(lang, `/${category.slug}`) }] },
      ]}
    />
  );
}
