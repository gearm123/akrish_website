import { loadContent } from "@/lib/content/store";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Listing } from "@/components/Listing";
import { getBrands, getCategories, getCategory, getKits, getModels } from "@/lib/catalog";
import { fill, hasEnglish, isLang, localePath, tr } from "@/lib/i18n";
import { getDictionary, realKitCount } from "@/lib/dictionary";
import { buildMetadata } from "@/lib/seo";
import { descriptionExtras, fitDescription, pageTitle } from "@/lib/seo-text";
import { vehicleDrawing } from "@/lib/picture-kind";
import { modelPicture, vehiclePhoto } from "@/lib/stock";
import { tempImage } from "@/lib/temp";

async function load(params: PageProps<"/[lang]/[category]/[brand]">["params"]) {
  await loadContent();
  const { lang, category: categorySlug, brand: brandSlug } = await params;
  const category = await getCategory(categorySlug);
  const brand = category && (await getBrands(category.id)).find((b) => b.slug === brandSlug);
  if (!isLang(lang) || !category || !brand) notFound();

  const t = getDictionary(lang);
  const kits = await getKits({ categoryId: category.id, brandId: brand.id });
  const names = { brand: tr(brand.name, lang), kind: category.kind ? tr(category.kind, lang) : "" };
  const title = fill(t.listing.brandHeading, names);
  return {
    lang,
    category,
    brand,
    t,
    path: `/${category.slug}/${brand.slug}`,
    title,
    intro: fill(brand.alias ? t.listing.brandIntroAlias : t.listing.brandIntro, { ...names, alias: brand.alias ?? "" }),
    kits,
    description: fitDescription(fill(t.listing.brandDescription, names), ...descriptionExtras(t, kits)),
  };
}

export async function generateStaticParams() {
  await loadContent();
  const all = await Promise.all(
    (await getCategories()).map(async (c) => (await getBrands(c.id)).map((b) => ({ category: c.slug, brand: b.slug }))),
  );
  return all.flat();
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[category]/[brand]">): Promise<Metadata> {
  await loadContent();
  const { lang, category, brand, path, title, description, kits } = await load(params);
  return buildMetadata({
    lang,
    path,
    title: pageTitle(title),
    image: "brand",
    description,
    english: hasEnglish(category.name, brand.name, brand.description),
    noindex: !kits.some((kit) => !kit.isSample && !kit.general),
  });
}

export default async function BrandPage({ params }: PageProps<"/[lang]/[category]/[brand]">) {
  await loadContent();
  const { lang, category, brand, t, path, title, intro, kits } = await load(params);
  const others = (await getBrands(category.id)).filter((b) => b.id !== brand.id);
  const models = await getModels({ categoryId: category.id, brandId: brand.id });

  // A brand without listed models is its own model.
  const own = vehiclePhoto(`${category.slug}-${brand.slug}`) ?? (models.length === 0 ? vehiclePhoto(brand.id) : undefined);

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
      banner={own?.src ?? tempImage(`brand-${category.slug}-${brand.slug}`)}
      wholeVehicle={Boolean(own)}
      tiles={{
        title: t.listing.models,
        compact: true,
        items: await Promise.all(models.map(async (m) => ({
          name: tr(m.name, lang),
          href: localePath(lang, `${path}/${m.slug}`),
          ...((await modelPicture(m.id)) ?? { image: vehicleDrawing(category.id), drawn: true }),
          count: realKitCount(kits.filter((kit) => kit.modelIds.includes(m.id)), lang),
        }))),
      }}
      subject={{ name: tr(brand.name, lang) }}
      path={path}
      scope={{ categoryId: category.id, brandId: brand.id }}
      links={[
        { title: t.listing.moreBrands, links: others.map((b) => ({ name: tr(b.name, lang), href: localePath(lang, `/${category.slug}/${b.slug}`) })) },
        { title: t.listing.upLinks, links: [{ name: tr(category.heading, lang), href: localePath(lang, `/${category.slug}`) }] },
      ]}
    />
  );
}
