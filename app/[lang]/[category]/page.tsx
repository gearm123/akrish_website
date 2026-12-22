import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Listing } from "@/components/Listing";
import { getBrands, getCategories, getCategory, getKits, getModels } from "@/lib/catalog";
import { homeMedia } from "@/lib/home";
import { getDictionary, hasEnglish, isLang, realKitCount, localePath, tr } from "@/lib/i18n";
import { canonicalPath, parseQuery, type SearchParams } from "@/lib/listing";
import { buildMetadata } from "@/lib/seo";
import { tempImage } from "@/lib/temp";

async function load(params: PageProps<"/[lang]/[category]">["params"]) {
  const { lang, category: slug } = await params;
  const category = await getCategory(slug);
  if (!isLang(lang) || !category) notFound();
  return { lang, category, kits: await getKits({ categoryId: category.id }) };
}

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/[category]">): Promise<Metadata> {
  const { lang, category, kits } = await load(params);
  const query = await parseQuery(searchParams as SearchParams);
  const page = query.page > 1 ? ` (${getDictionary(lang).listing.page.replace("{page}", String(query.page))})` : "";
  return buildMetadata({
    lang,
    path: canonicalPath(`/${category.slug}`, query),
    title: tr(category.seoTitle, lang) + page,
    image: `category-${category.slug}`,
    description: tr(category.seoDescription, lang),
    english: hasEnglish(category.name, category.description, category.seoTitle, category.seoDescription),
    noindex: kits.length === 0,
  });
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/[lang]/[category]">) {
  const { lang, category, kits } = await load(params);
  const t = getDictionary(lang);
  const brands = await getBrands(category.id);
  const otherTypes = (await getCategories()).filter((c) => c.id !== category.id && c.kind);
  const modelBrand = new Map((await getModels({ categoryId: category.id })).map((m) => [m.id, m.brandId]));

  return (
    <Listing
      lang={lang}
      title={tr(category.heading, lang)}
      description={tr(category.description, lang)}
      crumbs={[
        { name: t.home, path: "/" },
        { name: tr(category.name, lang), path: `/${category.slug}` },
      ]}
      banner={homeMedia.categories[category.slug] ?? tempImage(`banner-${category.slug}`)}
      tiles={{
        title: t.listing.brands,
        items: brands.map((b) => ({
          name: tr(b.name, lang),
          href: localePath(lang, `/${category.slug}/${b.slug}`),
          image: tempImage(`brand-${category.slug}-${b.slug}`),
          count: realKitCount(kits.filter((kit) => modelBrand.get(kit.modelId ?? "") === b.id), lang),
        })),
      }}
      subject={{ name: tr(category.name, lang) }}
      path={`/${category.slug}`}
      scope={{ categoryId: category.id }}
      query={await parseQuery(searchParams)}
      links={[{ title: t.listing.moreTypes, links: otherTypes.map((c) => ({ name: tr(c.heading, lang), href: localePath(lang, `/${c.slug}`) })) }]}
    />
  );
}
