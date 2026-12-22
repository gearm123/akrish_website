import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Listing } from "@/components/Listing";
import { getBrands, getCategories, getCategory, getKits } from "@/lib/catalog";
import { getDictionary, hasEnglish, isLang, localePath, tr } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";

async function load(params: PageProps<"/[lang]/[category]">["params"]) {
  const { lang, category: slug } = await params;
  const category = await getCategory(slug);
  if (!isLang(lang) || !category) notFound();
  return { lang, category, kits: await getKits({ categoryId: category.id }) };
}

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[category]">): Promise<Metadata> {
  const { lang, category, kits } = await load(params);
  return buildMetadata({
    lang,
    path: `/${category.slug}`,
    title: tr(category.seoTitle, lang),
    description: tr(category.seoDescription, lang),
    english: hasEnglish(category.name, category.description, category.seoTitle, category.seoDescription),
    noindex: kits.length === 0,
  });
}

export default async function CategoryPage({ params }: PageProps<"/[lang]/[category]">) {
  const { lang, category, kits } = await load(params);
  const t = getDictionary(lang);
  const brands = await getBrands(category.id);

  return (
    <Listing
      lang={lang}
      title={tr(category.name, lang)}
      description={tr(category.description, lang)}
      crumbs={[
        { name: t.home, path: "/" },
        { name: tr(category.name, lang), path: `/${category.slug}` },
      ]}
      links={{
        title: t.listing.brands,
        items: brands.map((b) => ({ name: tr(b.name, lang), href: localePath(lang, `/${category.slug}/${b.slug}`) })),
      }}
      kits={kits}
    />
  );
}
