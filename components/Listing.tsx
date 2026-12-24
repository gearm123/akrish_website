import Link from "next/link";
import type { ComponentProps } from "react";
import { notFound } from "next/navigation";
import { getBrands, getColors, getKits, getModels, getStyles, kitYears, modelYears, type KitFilter } from "@/lib/catalog";
import { hasColor } from "@/lib/variants";
import { fill, getDictionary, localePath, realKitCount, tr } from "@/lib/i18n";
import { breadcrumbList, type Crumb } from "@/lib/jsonld";
import { isFiltered, pageCount, pageOf, queryString, type ListingQuery } from "@/lib/listing";
import type { Lang } from "@/lib/types";
import { toKitCards } from "@/lib/view";
import { whatsappHref } from "@/lib/cart-message";
import { whatsappNumber } from "@/data/site-media";
import { categoryContent, modelContent } from "@/data/seo-content";
import { Filters } from "./Filters";
import { InfoStrip } from "./InfoStrip";
import { JsonLd } from "./JsonLd";
import { KitGrid } from "./KitGrid";
import { PageBanner } from "./PageBanner";
import { PhotoTiles, type Tile } from "./PhotoTiles";
import { SeoContent } from "./SeoContent";
import { Pagination } from "./Pagination";

type Props = {
  lang: Lang;
  title: string;
  description: string;
  crumbs: Crumb[];
  banner?: string;
  /** Large links: brands on a category page, models on a brand page. */
  tiles?: { title: string; items: Tile[]; compact?: boolean };
  /** The vehicle this page is about, for a design request. Set `isModel` on a model page. */
  subject: { name: string; isModel?: boolean };
  /** Unlocalized path of this page. */
  path: string;
  scope: Pick<KitFilter, "categoryId" | "brandId" | "modelId">;
  /** The filters and sort order of a page that lists everything. */
  query?: ListingQuery;
  /** The whole list of a category, rather than its few popular sets. */
  all?: boolean;
  links?: ComponentProps<typeof SeoContent>["links"];
};

const unfiltered: ListingQuery = { sort: "newest", page: 1 };
const POPULAR = 4;

/**
 * Shared layout of the category, brand and model pages. Category and brand pages show
 * a few popular sets; a model page and a category's "all sets" page list everything.
 */
export async function Listing({ lang, title, description, crumbs, banner, tiles, subject, path, scope, query = unfiltered, all = false, links }: Props) {
  const t = getDictionary(lang);
  const action = localePath(lang, path);
  const full = all || Boolean(scope.modelId);

  // Only offer the filters that can narrow this page down.
  const inScope = (await getModels({ categoryId: scope.categoryId, brandId: scope.brandId })).filter(
    (m) => !scope.modelId || m.id === scope.modelId,
  );
  const brands = scope.brandId ? undefined : await getBrands(scope.categoryId!);
  const brand = brands?.find((b) => b.slug === query.brand);
  const model = scope.modelId ? undefined : inScope.find((m) => m.slug === query.model && (!brand || m.brandId === brand.id));
  // Colours and styles that some kit on this page actually has.
  const stock = await getKits(scope);
  const colors = (await getColors()).filter((c) => stock.some((kit) => kit.variants.some((v) => hasColor(v.color, c.id))));
  const styles = (await getStyles()).filter((s) => stock.some((kit) => kit.style === s.id));
  const color = colors.find((c) => c.id === query.color);
  const style = styles.find((s) => s.id === query.style);
  const years = [...new Set([...inScope.flatMap(modelYears), ...stock.flatMap(kitYears)])].sort((a, b) => b - a);
  const year = query.year && years.includes(query.year) ? query.year : undefined;
  const applied: ListingQuery = { ...query, brand: brand?.slug, model: model?.slug, year, color: color?.id, style: style?.id };

  const kits = await getKits({
    categoryId: scope.categoryId,
    brandId: scope.brandId ?? brand?.id,
    modelId: scope.modelId ?? model?.id,
    year: applied.year,
    colorId: applied.color,
    styleId: applied.style,
    sort: applied.sort,
  });
  const pages = pageCount(kits.length);
  if (applied.page > pages) notFound();
  const count = kits.length === 1 ? t.listing.setCountOne : fill(t.listing.setCount, { count: String(kits.length) });
  // The business's own picks first: the drawn demo designs, then the featured sets.
  const popular = full ? [] : [...stock].sort((a, b) => Number(b.variants.length > 1) - Number(a.variants.length > 1) || Number(b.isFeatured) - Number(a.isFeatured)).slice(0, POPULAR);
  // The second part of a brand page's path is its category.
  const categoryPath = path.split("/").slice(0, 2).join("/");
  const message = fill(t.listing.requestMessage, { name: [subject.name, query.year].filter(Boolean).join(" ") });

  // Under the products, on the page itself only: a filtered or later page would repeat it.
  const main = !all && !isFiltered(applied) && applied.page === 1 && applied.sort === "newest";
  const content = main && !scope.brandId ? categoryContent[scope.categoryId!]?.[lang] : undefined;
  const modelText = main && scope.modelId && stock.length > 0 ? modelContent[scope.modelId]?.[lang] : undefined;

  return (
    <>
      <JsonLd data={breadcrumbList(lang, crumbs)} />
      <PageBanner
        lang={lang}
        crumbs={crumbs}
        breadcrumbsLabel={t.breadcrumbs}
        title={title}
        badge={realKitCount(stock, lang)}
        text={description}
        template={Boolean(scope.brandId) || all}
        image={banner}
      />
      <div className="light">
      {/* A model page is wider than the others, so three large cards fit across. */}
      <div className={scope.modelId || all ? "mx-auto w-full max-w-[110rem] px-4 py-6 md:px-10 md:py-8 lg:px-8" : "wrap py-10 md:py-14"}>
        {tiles && <PhotoTiles {...tiles} />}

        {stock.length === 0 ? (
          <div data-shared className="notch bg-panel p-6 md:p-8">
            <p className="max-w-2xl text-lg">{subject.isModel ? fill(t.listing.emptyModel, { name: subject.name }) : t.listing.empty}</p>
            <a href={whatsappHref(whatsappNumber, message)} target="_blank" rel="noopener noreferrer" className="btn mt-5">
              {subject.isModel ? t.listing.requestModel : t.listing.request}
              <span className="sr-only"> ({t.media.newTab})</span>
            </a>
          </div>
        ) : full ? (
          <section aria-label={t.listing.kits}>
              <Filters
                // Back and forward navigation must reset the selects.
                key={queryString(applied, 1)}
                action={action}
                values={{
                  brand: applied.brand ?? "",
                  model: applied.model ?? "",
                  year: applied.year ? String(applied.year) : "",
                  color: applied.color ?? "",
                  style: applied.style ?? "",
                  sort: applied.sort,
                }}
                brands={brands?.length ? brands.map((b) => ({ value: b.slug, label: tr(b.name, lang) })) : undefined}
                models={
                  scope.modelId || inScope.length === 0
                    ? undefined
                    : inScope.map((m) => ({
                        value: m.slug,
                        label: tr(m.name, lang),
                        brand: brands?.find((b) => b.id === m.brandId)?.slug ?? "",
                      }))
                }
                years={years}
                colors={colors.map((c) => ({ value: c.id, label: tr(c.name, lang) }))}
                styles={styles.map((s) => ({ value: s.id, label: tr(s.name, lang) }))}
                labels={t.filters}
                close={t.nav.close}
              >
                <p>{count}</p>
                {isFiltered(applied) && (
                  <Link href={action} className="block text-sm font-bold underline">{t.listing.clear}</Link>
                )}
              </Filters>
              <div className="mt-5">
                {kits.length > 0 ? (
                  <>
                    {/* A card remembers the colour picked on it, so a new colour filter starts the cards afresh. */}
                    <KitGrid key={applied.color ?? ""} kits={await toKitCards(pageOf(kits, applied.page), lang, { exact: subject.isModel, color: applied.color })} labels={t.kit} wide />
                    <Pagination page={applied.page} pages={pages} href={(page) => action + queryString(applied, page)} labels={t.listing} />
                  </>
                ) : (
                  <p className="notch bg-panel p-6">{t.listing.noMatch}</p>
                )}
              </div>
          </section>
        ) : (
          <section aria-labelledby="popular" className="border-t border-paper pt-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 id="popular" className="text-2xl md:text-3xl">{t.listing.popular}</h2>
              <Link href={localePath(lang, `${categoryPath}/sets`)} className="label-caps border-b-2 border-paper py-1">{t.featured.all}</Link>
            </div>
            <KitGrid kits={await toKitCards(popular, lang)} labels={t.kit} row framed={false} wide />
          </section>
        )}

        {main && (
          <SeoContent
            text={content ? { heading: content.heading, paragraphs: content.text } : modelText ? { paragraphs: [modelText] } : undefined}
            faq={content && { heading: t.listing.faq, items: content.faq }}
            links={links}
          />
        )}
      </div>
      <InfoStrip lang={lang} />
      </div>
    </>
  );
}
