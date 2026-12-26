import { loadContent } from "@/lib/content/store";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Listing } from "@/components/Listing";
import { getBrands, getCategories, getCategory, getKits, getModels } from "@/lib/catalog";
import { homeMedia } from "@/lib/home";
import { hasEnglish, isLang, localePath, tr } from "@/lib/i18n";
import { getDictionary, realKitCount } from "@/lib/dictionary";
import { quotedCategories } from "@/lib/model-content";
import { buildMetadata } from "@/lib/seo";
import { brandPicture } from "@/lib/stock";
import { tempImage } from "@/lib/temp";

async function load(params: PageProps<"/[lang]/[category]">["params"]) {
  await loadContent();
  const { lang, category: slug } = await params;
  const category = await getCategory(slug);
  if (!isLang(lang) || !category) notFound();
  return { lang, category, kits: await getKits({ categoryId: category.id }) };
}

export async function generateStaticParams() {
  await loadContent();
  return (await getCategories()).map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[category]">): Promise<Metadata> {
  await loadContent();
  const { lang, category, kits } = await load(params);
  return buildMetadata({
    lang,
    path: `/${category.slug}`,
    title: tr(category.seoTitle, lang),
    image: `category-${category.slug}`,
    description: tr(category.seoDescription, lang),
    english: hasEnglish(category.name, category.description, category.seoTitle, category.seoDescription),
    noindex: kits.length === 0 && !quotedCategories.has(category.id),
  });
}

export default async function CategoryPage({ params }: PageProps<"/[lang]/[category]">) {
  await loadContent();
  const { lang, category, kits } = await load(params);
  const t = getDictionary(lang);
  const brands = await getBrands(category.id);
  const otherTypes = (await getCategories()).filter((c) => c.id !== category.id && c.kind);
  const modelBrand = new Map((await getModels({ categoryId: category.id })).map((m) => [m.id, m.brandId]));
  const ofBrand = (brandId: string) => kits.filter((kit) => kit.modelIds.some((id) => modelBrand.get(id) === brandId));
  const tiles = await Promise.all(
    brands.map(async (b) => ({
      name: tr(b.name, lang),
      href: localePath(lang, `/${category.slug}/${b.slug}`),
      ...(await brandPicture(category.id, b.id, tempImage(`brand-${category.slug}-${b.slug}`))),
      count: realKitCount(ofBrand(b.id), lang),
    })),
  );

  return (
    <Listing
      lang={lang}
      title={tr(category.heading, lang)}
      description={tr(category.description, lang)}
      crumbs={[
        { name: t.home, path: "/" },
        { name: tr(category.name, lang), path: `/${category.slug}` },
      ]}
      banner={homeMedia().categories[category.slug] ?? tempImage(`banner-${category.slug}`)}
      tiles={{
        title: t.listing.brands,
        items: tiles,
      }}
      subject={{ name: tr(category.name, lang) }}
      path={`/${category.slug}`}
      scope={{ categoryId: category.id }}
      links={[{ title: t.listing.moreTypes, links: otherTypes.map((c) => ({ name: tr(c.heading, lang), href: localePath(lang, `/${c.slug}`) })) }]}
    />
  );
}
