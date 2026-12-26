import { EditLink } from "./EditLink";
import Link from "next/link";
import type { ComponentProps } from "react";
import { notFound } from "next/navigation";
import { getBrands, getColors, getKits, getModels, getStyles, isSet, modelYears, setRank, type KitFilter } from "@/lib/catalog";
import { hasColor } from "@/lib/variants";
import { fill, localePath, tr } from "@/lib/i18n";
import { getDictionary, kitCount, realKitCount } from "@/lib/dictionary";
import { breadcrumbList, type Crumb } from "@/lib/jsonld";
import { isFiltered, pageCount, pageOf, queryString, type ListingQuery } from "@/lib/listing";
import type { Kit, Lang } from "@/lib/types";
import { photosFirst } from "@/lib/stock";
import { cardLabels, customSetCard, quoteHref, toKitCards } from "@/lib/view";
import { whatsappHref } from "@/lib/cart-message";
import { fillValues } from "@/lib/text-values";
import { content as siteContent } from "@/lib/content/store";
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
  /** The banner is a vehicle photo, to be shown whole. */
  wholeVehicle?: boolean;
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
export async function Listing({ lang, title, description, crumbs, banner, wholeVehicle, tiles, subject, path, scope, query = unfiltered, all = false, links }: Props) {
  const t = getDictionary(lang);
  const { whatsappNumber, brandText, categoryText, categoryContent, modelContent } = siteContent();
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
  // A model's page offers its own years only; wider pages also those a whole brand's or type's product names.
  const named = scope.modelId ? [] : stock.filter((kit) => kit.years).flatMap(modelYears);
  const years = [...new Set([...inScope.flatMap(modelYears), ...named])].sort((a, b) => b - a);
  const year = query.year && years.includes(query.year) ? query.year : undefined;
  const applied: ListingQuery = { ...query, brand: brand?.slug, model: model?.slug, year, color: color?.id, style: style?.id };

  const found = await getKits({
    categoryId: scope.categoryId,
    brandId: scope.brandId ?? brand?.id,
    modelId: scope.modelId ?? model?.id,
    year: applied.year,
    colorId: applied.color,
    styleId: applied.style,
    sort: applied.sort,
  });
  // A chosen price order stays as asked.
  const kits = applied.sort === "newest" ? await photosFirst(found) : found;
  // A model's page shows everything it has at once, in groups; other full lists are paged.
  const pages = scope.modelId ? 1 : pageCount(kits.length);
  if (applied.page > pages) notFound();
  const count = kitCount(kits.length, lang);
  // The business's own picks first: the drawn demo designs, then the featured sets.
  const rank = (kit: Kit) => (kit.variants.length > 1 ? 0 : kit.isFeatured ? 1 : kit.type === "set" ? 2 : kit.type === "oem" ? 3 : 4);
  const popular = full ? [] : (await photosFirst(stock.filter((kit) => !kit.brandId).sort((a, b) => rank(a) - rank(b)))).slice(0, POPULAR);
  const brandWide = full ? [] : await photosFirst(stock.filter((kit) => kit.brandId));
  // A list with no set in it is not headed as one.
  const sets = stock.some(isSet);
  // No ready set for this model itself (a demo design is none): the list opens with one designed for it.
  const noSet = Boolean(scope.modelId) && !stock.some((kit) => !kit.general && !kit.isSample && isSet(kit));
  // Nothing real made for it at all: scripts/seo-check.mjs keeps such a page out of search.
  const noProduct = Boolean(scope.modelId) && !stock.some((kit) => !kit.general && !kit.isSample);
  const custom = noSet ? customSetCard({ id: scope.modelId!, name: subject.name }, scope.categoryId!, tr(inScope[0]?.name ?? { he: "" }, lang), lang) : undefined;
  // A model's page has one grid of sets (designs, full sets, factory-match sets) and one of everything else.
  const setKits = kits.filter(isSet);
  // A chosen price order runs through the whole grid.
  if (applied.sort === "newest") setKits.sort((a, b) => setRank(a) - setRank(b));
  const groups = scope.modelId
    ? [
        { id: "sets" as const, kits: setKits, first: custom },
        { id: "item" as const, kits: kits.filter((kit) => !isSet(kit)), first: undefined },
      ].filter((g) => g.kits.length > 0 || g.first)
    : [];
  const cards = (list: Kit[]) => toKitCards(list, lang, { exact: subject.isModel, color: applied.color, modelId: scope.modelId });
  // The second part of a brand page's path is its category.
  const categoryPath = path.split("/").slice(0, 2).join("/");
  const message = fill(t.listing.requestMessage, { name: [subject.name, query.year].filter(Boolean).join(" ") });

  // Under the products, on the page itself only: a filtered or later page would repeat it.
  const main = !all && !isFiltered(applied) && applied.page === 1 && applied.sort === "newest";
  const content = main && !scope.brandId ? categoryContent[scope.categoryId!]?.[lang] : undefined;
  // A page's own text: a model's, a brand's, or that of a category without the longer wording.
  const own = !main || all
    ? undefined
    : scope.modelId
      ? modelContent[scope.modelId]
      : scope.brandId
        ? brandText[`${scope.categoryId}/${scope.brandId}`]
        : categoryText[scope.categoryId!];
  const catalog = content || own ? await getKits() : [];
  const values = (text: string) => fillValues(text, catalog, lang);

  return (
    <>
      <JsonLd data={breadcrumbList(lang, crumbs)} />
      <PageBanner
        lang={lang}
        crumbs={crumbs}
        breadcrumbsLabel={t.breadcrumbs}
        title={title}
        // A full list has a count in its toolbar too, and the two are the same one.
        badge={full && stock.length > 0 ? count : realKitCount(stock, lang)}
        text={description}
        template={Boolean(scope.brandId) || all}
        image={banner}
        wholeVehicle={wholeVehicle}
      />
      <div className="light">
      {/* Category pages only: brands and models are edited from their list. */}
      {path === categoryPath && <div className="wrap pt-3"><EditLink category={path.split("/")[1]} /></div>}
      {/* A model page is wider than the others, so three large cards fit across. */}
      <div className={scope.modelId || all ? "mx-auto w-full max-w-[110rem] px-4 py-6 md:px-10 md:py-8 lg:px-8" : "wrap py-10 md:py-14"}>
        {tiles && <PhotoTiles {...tiles} />}

        {stock.length === 0 && !scope.brandId && !scope.modelId ? (
          <div data-shared className="notch mb-8 bg-panel p-6 md:p-8">
            <p className="max-w-2xl text-lg">{t.listing.emptyCategory}</p>
            <a href={quoteHref(subject.name, lang)} target="_blank" rel="noopener noreferrer" className="btn mt-5">
              {t.kit.quote}
              <span className="sr-only"> ({t.media.newTab})</span>
            </a>
          </div>
        ) : stock.length === 0 && !scope.modelId && (
          <div data-shared className="notch mb-8 bg-panel p-6 md:p-8">
            <p className="max-w-2xl text-lg">{t.listing.empty}</p>
            <a href={whatsappHref(whatsappNumber, message)} target="_blank" rel="noopener noreferrer" className="btn mt-5">
              {t.listing.request}
              <span className="sr-only"> ({t.media.newTab})</span>
            </a>
          </div>
        )}

        {stock.length === 0 && !custom ? null : full ? (
          <section aria-label={t.listing.kits} data-no-product={noProduct || undefined}>
              {/* A short list needs no filtering or sorting. */}
              {stock.length > 6 ? (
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
              ) : (
                isFiltered(applied) && <Link href={action} className="block text-sm font-bold underline">{t.listing.clear}</Link>
              )}
              <div className="mt-5">
                {kits.length > 0 || custom ? (
                  <>
                    {/* A card remembers the colour picked on it, so a new colour filter starts the cards afresh. */}
                    {scope.modelId ? (
                      await Promise.all(
                        groups.map(async (g) => (
                          <section key={g.id} aria-labelledby={`group-${g.id}`} data-shared={g.id === "item" || undefined} className="mb-12">
                            <h2 id={`group-${g.id}`} className="mb-5 border-b border-paper pb-3 text-2xl">{t.listing.groups[g.id]}</h2>
                            {/* Only a priced item that is added to the cart in a material and finish. */}
                            {g.id === "item" && g.kits.some((kit) => kit.price !== undefined && kit.materialIds.length > 0) && (
                              <p className="-mt-2 mb-4 text-sm text-muted">{t.product.rowNote}</p>
                            )}
                            <KitGrid key={applied.color ?? ""} kits={[...(g.first ? [g.first] : []), ...(await cards(g.kits))]} labels={cardLabels(lang)} wide />
                          </section>
                        )),
                      )
                    ) : (
                      <KitGrid key={applied.color ?? ""} kits={await cards(pageOf(kits, applied.page))} labels={cardLabels(lang)} wide />
                    )}
                    <Pagination page={applied.page} pages={pages} href={(page) => action + queryString(applied, page)} labels={t.listing} />
                  </>
                ) : (
                  <p className="notch bg-panel p-6">{sets ? t.listing.noMatch : t.listing.noProductsMatch}</p>
                )}
              </div>
          </section>
        ) : (
          <section aria-labelledby="popular" className="border-t border-paper pt-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 id="popular" className="text-2xl md:text-3xl">{popular.some(isSet) ? t.listing.popular : t.listing.products}</h2>
              <Link href={localePath(lang, `${categoryPath}/sets`)} className="tap label-caps border-b-2 border-paper py-1">{sets ? t.featured.all : t.listing.allProducts}</Link>
            </div>
            <KitGrid kits={await toKitCards(popular, lang)} labels={cardLabels(lang)} row framed={false} wide />
          </section>
        )}

        {brandWide.length > 0 && (
          <section aria-labelledby="brand-wide" className="mt-12 border-t border-paper pt-6">
            <h2 id="brand-wide" className="mb-5 text-2xl md:text-3xl">{t.listing.brandProducts}</h2>
            <KitGrid kits={await toKitCards(brandWide, lang)} labels={cardLabels(lang)} row framed={false} wide />
          </section>
        )}

        {main && (
          <SeoContent
            text={content ? { heading: content.heading, paragraphs: content.text.map(values) } : own ? { paragraphs: values(own[lang]).split("\n") } : undefined}
            faq={content && { heading: t.listing.faq, items: content.faq }}
            links={links}
          />
        )}
      </div>
      <InfoStrip lang={lang} quoted={!stock.some((kit) => kit.price !== undefined)} />
      </div>
    </>
  );
}
