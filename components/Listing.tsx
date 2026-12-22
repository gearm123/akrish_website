import Link from "next/link";
import { notFound } from "next/navigation";
import { getBrands, getColors, getKits, getModels, getStyles, modelYears, type KitFilter } from "@/lib/catalog";
import { fill, getDictionary, localePath, tr } from "@/lib/i18n";
import { breadcrumbList, type Crumb } from "@/lib/jsonld";
import { isFiltered, pageCount, pageOf, queryString, type ListingQuery } from "@/lib/listing";
import type { Lang } from "@/lib/types";
import { toKitCards } from "@/lib/view";
import { Breadcrumbs } from "./Breadcrumbs";
import { Filters } from "./Filters";
import { JsonLd } from "./JsonLd";
import { KitGrid } from "./KitGrid";
import { Pagination } from "./Pagination";

type Props = {
  lang: Lang;
  title: string;
  description: string;
  crumbs: Crumb[];
  links?: { title: string; items: { name: string; href: string }[] };
  /** Unlocalized path of this page. */
  path: string;
  scope: Pick<KitFilter, "categoryId" | "brandId" | "modelId">;
  query: ListingQuery;
};

/** Shared layout of the category, brand and model pages. */
export async function Listing({ lang, title, description, crumbs, links, path, scope, query }: Props) {
  const t = getDictionary(lang);
  const action = localePath(lang, path);

  // Only offer the filters that can narrow this page down.
  const inScope = (await getModels({ categoryId: scope.categoryId, brandId: scope.brandId })).filter(
    (m) => !scope.modelId || m.id === scope.modelId,
  );
  const brands = scope.brandId ? undefined : await getBrands(scope.categoryId!);
  const brand = brands?.find((b) => b.slug === query.brand);
  const model = scope.modelId ? undefined : inScope.find((m) => m.slug === query.model && (!brand || m.brandId === brand.id));
  // Colours and styles that some kit on this page actually has.
  const stock = await getKits(scope);
  const colors = (await getColors()).filter((c) => stock.some((kit) => kit.colorGroup === c.id));
  const styles = (await getStyles()).filter((s) => stock.some((kit) => kit.style === s.id));
  const color = colors.find((c) => c.id === query.color);
  const style = styles.find((s) => s.id === query.style);
  const years = [...new Set(inScope.flatMap(modelYears))].sort((a, b) => b - a);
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
  const hasStock = isFiltered(applied) || kits.length > 0;

  return (
    <div className="light">
      <div className="wrap py-10 md:py-14">
        <JsonLd data={breadcrumbList(lang, crumbs)} />
        <Breadcrumbs lang={lang} crumbs={crumbs} label={t.breadcrumbs} />
        <h1 className="mt-6 text-3xl md:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">{description}</p>

        {links && links.items.length > 0 && (
          <section className="mt-8">
            <h2 className="label-caps font-sans">{links.title}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {links.items.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="btn border-paper px-4 py-2">
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-10">
          <h2 className="mb-6 border-b border-paper pb-3 text-2xl">{t.listing.kits}</h2>
          {hasStock ? (
            <>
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
              />
              <div className="my-5 flex flex-wrap items-center gap-x-4 gap-y-2">
                <p className="text-muted">{fill(t.listing.count, { count: String(kits.length) })}</p>
                {isFiltered(applied) && (
                  <Link href={action} className="font-bold underline">{t.listing.clear}</Link>
                )}
              </div>
              {kits.length > 0 ? (
                <>
                  <KitGrid kits={await toKitCards(pageOf(kits, applied.page), lang)} labels={t.kit} />
                  <Pagination page={applied.page} pages={pages} href={(page) => action + queryString(applied, page)} labels={t.listing} />
                </>
              ) : (
                <p className="notch bg-panel p-6">{t.listing.noMatch}</p>
              )}
            </>
          ) : (
            <p className="notch bg-panel p-6">
              {t.listing.empty}{" "}
              <Link href={`${localePath(lang, "/")}#contact`} className="font-bold underline">{t.custom.cta}</Link>
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
