import { loadContent } from "@/lib/content/store";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { KitGrid } from "@/components/KitGrid";
import { Pagination } from "@/components/Pagination";
import { getKits, searchCatalog } from "@/lib/catalog";
import { fill, isLang, localePath, tr } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionary";
import { pageCount, pageOf, parseQuery } from "@/lib/listing";
import { photosFirst } from "@/lib/stock";
import { buildMetadata } from "@/lib/seo";
import { cardLabels, toKitCards } from "@/lib/view";

export async function generateMetadata({ params }: PageProps<"/[lang]/search">): Promise<Metadata> {
  await loadContent();
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  return buildMetadata({
    lang,
    path: "/search",
    title: fill(t.listing.metaTitle, { name: t.search.title }),
    description: t.search.description,
    noindex: true,
  });
}

export default async function SearchPage({ params, searchParams }: PageProps<"/[lang]/search">) {
  await loadContent();
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 100) : "";
  const { page } = await parseQuery(searchParams);
  // Without a query the page lists every kit.
  const matches = query ? await searchCatalog(query) : { brands: [], models: [], kits: await getKits({ sort: "newest" }) };
  const found = { ...matches, kits: await photosFirst(matches.kits) };
  const pages = pageCount(found.kits.length);
  if (page > pages) notFound();
  const action = localePath(lang, "/search");

  const links = [
    {
      title: t.listing.brands,
      items: found.brands.map(({ brand, category }) => ({
        name: fill(t.listing.brandTitle, { brand: tr(brand.name, lang), category: tr(category.name, lang) }),
        href: localePath(lang, `/${category.slug}/${brand.slug}`),
      })),
    },
    {
      title: t.listing.models,
      items: found.models.map(({ model, brand, category }) => ({
        name: `${tr(brand.name, lang)} ${tr(model.name, lang)}`,
        href: localePath(lang, `/${category.slug}/${brand.slug}/${model.slug}`),
      })),
    },
  ].filter((list) => list.items.length > 0);

  return (
    <div className="light">
      <div className="wrap py-10 md:py-14">
        <h1 className="text-3xl md:text-5xl">{t.search.title}</h1>
        {/* A native GET form: the query lives in the URL and works without JavaScript. */}
        <form key={query} action={action} role="search" className="mt-6 flex max-w-2xl gap-2">
          <input
            type="search"
            name="q"
            required
            maxLength={100}
            defaultValue={query}
            aria-label={t.search.label}
            placeholder={t.search.label}
            className="h-12 min-w-0 flex-1 rounded-[3px] border border-field bg-ink px-4"
          />
          <button type="submit" className="btn h-12">{t.search.submit}</button>
        </form>

        {!query && <p className="mt-8 text-muted">{t.search.hint}</p>}
        {query && links.length === 0 && found.kits.length === 0 && (
          <p className="notch mt-8 bg-panel p-6">{fill(t.search.empty, { query })}</p>
        )}

        {links.map((list) => (
          <section key={list.title} className="mt-8">
            <h2 className="label-caps font-sans">{list.title}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {list.items.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="btn px-4 py-2">{item.name}</Link>
                </li>
              ))}
            </ul>
          </section>
        ))}

        {found.kits.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-6 border-b border-paper pb-3 text-2xl">{t.listing.kits}</h2>
            <p className="mb-5 text-muted">{fill(t.listing.count, { count: String(found.kits.length) })}</p>
            <KitGrid kits={await toKitCards(pageOf(found.kits, page), lang)} labels={cardLabels(lang)} />
            <Pagination
              page={page}
              pages={pages}
              href={(n) => {
                const params = new URLSearchParams({ ...(query ? { q: query } : {}), ...(n > 1 ? { page: String(n) } : {}) });
                return params.size ? `${action}?${params}` : action;
              }}
              labels={t.listing}
            />
          </section>
        )}
      </div>
    </div>
  );
}
