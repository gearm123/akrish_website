import { loadContent } from "@/lib/content/store";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Listing } from "@/components/Listing";
import { formatYears, getBrands, getCategories, getCategory, getKits, getModels, vehicleName } from "@/lib/catalog";
import { modelOfBrand } from "@/lib/hebrew";
import { fill, hasEnglish, isLang, localePath, tr } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionary";
import { hasOwnContent } from "@/lib/model-content";
import { canonicalPath, parseQuery, type SearchParams } from "@/lib/listing";
import { buildMetadata } from "@/lib/seo";
import { descriptionExtras, fitDescription, pageTitle } from "@/lib/seo-text";
import { modelPhoto } from "@/lib/stock";

async function load(params: PageProps<"/[lang]/[category]/[brand]/[model]">["params"]) {
  await loadContent();
  const { lang, category: categorySlug, brand: brandSlug, model: modelSlug } = await params;
  const category = await getCategory(categorySlug);
  const brand = category && (await getBrands(category.id)).find((b) => b.slug === brandSlug);
  const model = brand && (await getModels({ categoryId: category.id, brandId: brand.id })).find((m) => m.slug === modelSlug);
  if (!isLang(lang) || !category || !brand || !model) notFound();

  const t = getDictionary(lang);
  const names = { brand: tr(brand.name, lang), model: tr(model.name, lang) };
  const vehicle = vehicleName(names.brand, names.model);
  // The wording for the places that read "ל-<vehicle>".
  const target = modelOfBrand(names.brand, names.model);
  // The brand is named in English; the Hebrew title adds its Hebrew name in brackets.
  const latin = tr(brand.name, "en");
  const hebrew = brand.alias ?? (brand.name.he === latin ? undefined : brand.name.he);
  const heading = fill(t.listing.modelHeading, { model: vehicleName(latin, names.model) });
  const seoTitle = lang === "he" && hebrew ? `${heading} (${hebrew})` : heading;
  const kits = await getKits({ modelId: model.id });
  return {
    lang,
    category,
    brand,
    model,
    t,
    path: `/${category.slug}/${brand.slug}/${model.slug}`,
    title: heading,
    seoTitle,
    vehicle,
    target,
    description: fitDescription(fill(t.listing.modelDescription, { vehicle: target }), ...descriptionExtras(t, kits)),
    intro: brand.alias ? fill(t.listing.modelIntroAlias, { model: names.model }) : fill(t.listing.modelIntro, { vehicle: target }),
    kits,
  };
}

export async function generateStaticParams() {
  await loadContent();
  const all = await Promise.all(
    (await getCategories()).map(async (c) => {
      const brands = await getBrands(c.id);
      return (await getModels({ categoryId: c.id })).map((m) => ({
        category: c.slug,
        brand: brands.find((b) => b.id === m.brandId)!.slug,
        model: m.slug,
      }));
    }),
  );
  return all.flat();
}

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/[category]/[brand]/[model]">): Promise<Metadata> {
  await loadContent();
  const { lang, category, brand, model, path, seoTitle, description, kits } = await load(params);
  const query = await parseQuery(searchParams as SearchParams);
  const page = query.page > 1 ? ` (${getDictionary(lang).listing.page.replace("{page}", String(query.page))})` : "";
  return buildMetadata({
    lang,
    path: canonicalPath(path, query),
    title: pageTitle(seoTitle + page),
    image: "model",
    description,
    english: hasEnglish(category.name, brand.name, model.name, model.description),
    noindex: !hasOwnContent(model.id, kits),
  });
}

export default async function ModelPage({ params, searchParams }: PageProps<"/[lang]/[category]/[brand]/[model]">) {
  await loadContent();
  const { lang, category, brand, model, t, path, title, target, intro } = await load(params);
  // Models of the same brand first; a brand with only one shows its neighbours of the same type.
  const all = (await getModels({ categoryId: category.id })).filter((m) => m.id !== model.id);
  const sameBrand = all.filter((m) => m.brandId === brand.id);
  const brands = await getBrands(category.id);
  const related = (sameBrand.length > 0 ? sameBrand : all).slice(0, 8).map((m) => {
    const b = brands.find((x) => x.id === m.brandId)!;
    return { name: vehicleName(tr(b.name, lang), tr(m.name, lang)), href: localePath(lang, `/${category.slug}/${b.slug}/${m.slug}`) };
  });
  const ranges = formatYears(model, t.kit.present);
  const years = ranges && `${t.kit.years}: ${ranges}.`;
  const photo = modelPhoto(model.id);

  return (
    <Listing
      lang={lang}
      title={title}
      description={years ? `${intro} ${years}` : intro}
      crumbs={[
        { name: t.home, path: "/" },
        { name: tr(category.name, lang), path: `/${category.slug}` },
        { name: tr(brand.name, lang), path: `/${category.slug}/${brand.slug}` },
        { name: tr(model.name, lang), path },
      ]}
      banner={photo?.src}
      wholeVehicle={Boolean(photo)}
      subject={{ name: target, isModel: true }}
      path={path}
      scope={{ modelId: model.id, categoryId: category.id, brandId: brand.id }}
      query={await parseQuery(searchParams)}
      links={[
        { title: t.listing.related, links: related },
        {
          title: t.listing.upLinks,
          links: [
            { name: fill(t.listing.allModels, { name: tr(brand.name, lang) }), href: localePath(lang, `/${category.slug}/${brand.slug}`) },
            { name: tr(category.heading, lang), href: localePath(lang, `/${category.slug}`) },
          ],
        },
      ]}
    />
  );
}
