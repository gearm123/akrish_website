import type { Metadata } from "next";
import Link from "next/link";
import { CatalogList } from "@/components/panel/CatalogList";
import { PageTitle } from "@/components/panel/PageTitle";
import { isKind, listItems } from "@/lib/admin/items";
import { options } from "@/lib/admin/options";
import { requireRole } from "@/lib/admin/session";

export const metadata: Metadata = { title: "קטגוריות ודגמים" };

const tabs = [
  { kind: "categories", label: "קטגוריות", add: "הוספת קטגוריה", about: "סוגי הכלים. מופיעים בתפריט, בדף הבית ובדף לכל קטגוריה." },
  { kind: "brands", label: "יצרנים", add: "הוספת יצרן", about: "יצרני הכלים. יצרן מופיע בדף הקטגוריה אחרי שיש לו דגם בה." },
  { kind: "models", label: "דגמים", add: "הוספת דגם", about: "הדגמים של כל יצרן. לכל דגם דף באתר עם המוצרים שלו." },
] as const;

export default async function CatalogPage({ searchParams }: PageProps<"/admin/catalog">) {
  await requireRole("admin");
  const { tab } = await searchParams;
  const kind = typeof tab === "string" && isKind(tab) ? tab : "categories";
  const current = tabs.find((t) => t.kind === kind)!;
  const [items, { categories }] = await Promise.all([listItems(kind), options()]);
  return (
    <>
      <PageTitle title={current.label} about={`${current.about} כאן משנים את הסדר ומה מוסתר.`}>
        <Link href={`/admin/catalog/${kind}/new`} className="btn btn-primary">{current.add}</Link>
      </PageTitle>
      <nav aria-label="סוג" className="mb-3 flex gap-2">
        {tabs.map((t) => (
          <Link key={t.kind} href={`/admin/catalog?tab=${t.kind}`} aria-current={t.kind === kind ? "page" : undefined} className={`btn ${t.kind === kind ? "btn-primary" : ""}`}>{t.label}</Link>
        ))}
      </nav>
      <CatalogList key={kind} kind={kind} items={items} categories={categories} />
    </>
  );
}
