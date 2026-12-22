import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Listing } from "@/components/Listing";
import { formatYears, getBrands, getCategories, getCategory, getKits, getModels, modelTitle } from "@/lib/catalog";
import { fill, getDictionary, hasEnglish, isLang, tr } from "@/lib/i18n";
import { canonicalPath, parseQuery, type SearchParams } from "@/lib/listing";
import { buildMetadata } from "@/lib/seo";
import { modelPhoto } from "@/lib/stock";

async function load(params: PageProps<"/[lang]/[category]/[brand]/[model]">["params"]) {
  const { lang, category: categorySlug, brand: brandSlug, model: modelSlug } = await params;
  const category = await getCategory(categorySlug);
  const brand = category && (await getBrands(category.id)).find((b) => b.slug === brandSlug);
  const model = brand && (await getModels({ categoryId: category.id, brandId: brand.id })).find((m) => m.slug === modelSlug);
  if (!isLang(lang) || !category || !brand || !model) notFound();

  const t = getDictionary(lang);
  const names = { brand: tr(brand.name, lang), model: tr(model.name, lang) };
  const vehicle = `${names.brand} ${names.model}`;
  const title = fill(t.listing.modelHeading, { model: modelTitle(names.brand, names.model) });
  return {
    lang,
    category,
    brand,
    model,
    t,
    path: `/${category.slug}/${brand.slug}/${model.slug}`,
    title,
    vehicle,
    description: fill(t.listing.modelDescription, names),
    kits: await getKits({ modelId: model.id }),
  };
}

export async function generateStaticParams() {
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
  const { lang, category, brand, model, t, path, title, description, kits } = await load(params);
  const query = await parseQuery(searchParams as SearchParams);
  const page = query.page > 1 ? ` (${getDictionary(lang).listing.page.replace("{page}", String(query.page))})` : "";
  return buildMetadata({
    lang,
    path: canonicalPath(path, query),
    title: fill(t.listing.seoTitle, { name: title }) + page,
    description,
    english: hasEnglish(category.name, brand.name, model.name, model.description),
    noindex: kits.length === 0,
  });
}

export default async function ModelPage({ params, searchParams }: PageProps<"/[lang]/[category]/[brand]/[model]">) {
  const { lang, category, brand, model, t, path, title, vehicle, description } = await load(params);
  const ranges = formatYears(model, t.kit.present);
  const years = ranges && `${t.kit.years}: ${ranges}.`;

  return (
    <Listing
      lang={lang}
      title={title}
      description={years ? `${description} ${years}` : description}
      crumbs={[
        { name: t.home, path: "/" },
        { name: tr(category.name, lang), path: `/${category.slug}` },
        { name: tr(brand.name, lang), path: `/${category.slug}/${brand.slug}` },
        { name: tr(model.name, lang), path },
      ]}
      banner={modelPhoto(model.id)}
      subject={{ name: vehicle, isModel: true }}
      path={path}
      scope={{ modelId: model.id, categoryId: category.id, brandId: brand.id }}
      query={await parseQuery(searchParams)}
    />
  );
}
