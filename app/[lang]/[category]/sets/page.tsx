import { loadContent } from "@/lib/content/store";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Listing } from "@/components/Listing";
import { getCategories, getCategory, getKits, isSet } from "@/lib/catalog";
import { homeMedia } from "@/lib/home";
import { fill, hasEnglish, isLang, tr } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionary";
import { canonicalPath, parseQuery, type SearchParams } from "@/lib/listing";
import { buildMetadata } from "@/lib/seo";
import { fitDescription, pageTitle } from "@/lib/seo-text";
import { tempImage } from "@/lib/temp";

/** Every set and product of one category, with filters and sorting. */
async function load(params: PageProps<"/[lang]/[category]/sets">["params"]) {
  await loadContent();
  const { lang, category: slug } = await params;
  const category = await getCategory(slug);
  if (!isLang(lang) || !category) notFound();

  const t = getDictionary(lang);
  const names = { name: tr(category.name, lang) };
  const kits = await getKits({ categoryId: category.id });
  // A category with no set in it lists "products".
  const sets = kits.some(isSet);
  const intro = fill(sets ? t.listing.allDescription : t.listing.allProductsDescription, names);
  return {
    lang,
    category,
    t,
    path: `/${category.slug}/sets`,
    title: fill(sets ? t.listing.allHeading : t.listing.allProductsHeading, names),
    crumb: sets ? t.featured.all : t.listing.allProducts,
    description: fitDescription(intro, ...t.listing.descriptionExtras),
    intro,
    kits,
  };
}

export async function generateStaticParams() {
  await loadContent();
  return (await getCategories()).map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/[category]/sets">): Promise<Metadata> {
  await loadContent();
  const { lang, category, path, title, description, kits } = await load(params);
  const query = await parseQuery(searchParams as SearchParams);
  const page = query.page > 1 ? ` (${getDictionary(lang).listing.page.replace("{page}", String(query.page))})` : "";
  return buildMetadata({
    lang,
    path: canonicalPath(path, query),
    title: pageTitle(title + page),
    image: `category-${category.slug}`,
    description,
    english: hasEnglish(category.name),
    noindex: !kits.some((kit) => !kit.isSample),
  });
}

export default async function CategorySetsPage({ params, searchParams }: PageProps<"/[lang]/[category]/sets">) {
  await loadContent();
  const { lang, category, t, path, title, crumb, intro } = await load(params);

  return (
    <Listing
      lang={lang}
      title={title}
      description={intro}
      crumbs={[
        { name: t.home, path: "/" },
        { name: tr(category.name, lang), path: `/${category.slug}` },
        { name: crumb, path },
      ]}
      banner={homeMedia().categories[category.slug] ?? tempImage(`banner-${category.slug}`)}
      subject={{ name: tr(category.name, lang) }}
      path={path}
      scope={{ categoryId: category.id }}
      query={await parseQuery(searchParams)}
      all
    />
  );
}
