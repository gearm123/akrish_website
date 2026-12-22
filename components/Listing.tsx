import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBrands, getColors, getKits, getModels, getStyles, modelYears, type KitFilter } from "@/lib/catalog";
import { fill, getDictionary, kitCount, localePath, tr } from "@/lib/i18n";
import { breadcrumbList, type Crumb } from "@/lib/jsonld";
import { isFiltered, pageCount, pageOf, queryString, type ListingQuery } from "@/lib/listing";
import type { Lang } from "@/lib/types";
import { toKitCards } from "@/lib/view";
import { Filters } from "./Filters";
import { JsonLd } from "./JsonLd";
import { KitGrid } from "./KitGrid";
import { PageBanner } from "./PageBanner";
import { Pagination } from "./Pagination";

type Props = {
  lang: Lang;
  title: string;
  description: string;
  crumbs: Crumb[];
  banner?: string;
  links?: { title: string; items: { name: string; href: string }[] };
  /** Large photo links, on the category page. */
  tiles?: { title: string; items: { name: string; href: string; image?: string; count?: string }[] };
  /** Unlocalized path of this page. */
  path: string;
  scope: Pick<KitFilter, "categoryId" | "brandId" | "modelId">;
  query: ListingQuery;
};

/** Shared layout of the category, brand and model pages. */
export async function Listing({ lang, title, description, crumbs, banner, links, tiles, path, scope, query }: Props) {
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
    <>
      <JsonLd data={breadcrumbList(lang, crumbs)} />
      <PageBanner
        lang={lang}
        crumbs={crumbs}
        breadcrumbsLabel={t.breadcrumbs}
        title={title}
        badge={stock.length > 0 ? kitCount(stock.length, lang) : undefined}
        text={description}
        image={banner}
      />
      <div className="light">
      <div className="wrap py-10 md:py-14">
        {tiles && tiles.items.length > 0 && (
          <section className="mb-12">
            <h2 className="mb-6 border-b border-paper pb-3 text-2xl">{tiles.title}</h2>
            <ul className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-3">
              {tiles.items.map((tile) => (
                <li key={tile.href}>
                  <Link href={tile.href} className="notch dark-texture group relative isolate flex aspect-[4/3] items-end overflow-hidden bg-[#101014] text-white">
                    {tile.image && (
                      <Image
                        src={tile.image}
                        alt=""
                        fill
                        sizes="(min-width: 1520px) 462px, (min-width: 1024px) 33vw, 50vw"
                        className="-z-20 object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                      />
                    )}
                    <span aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-black/85 via-black/25 to-transparent" />
                    <span className="block min-w-0 p-3 md:p-5">
                      {tile.count && <span className="label-caps mb-1 block text-[0.625rem] text-white/80">{tile.count}</span>}
                      <span className="font-heading block text-xl font-black uppercase leading-tight md:text-3xl">{tile.name}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {links && links.items.length > 0 && (
          <section className="mb-10">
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

        <section>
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
    </>
  );
}
