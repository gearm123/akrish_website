import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ItemEditor } from "@/components/panel/ItemEditor";
import { PageTitle } from "@/components/panel/PageTitle";
import { emptyItem, getItem, isKind, kinds } from "@/lib/admin/items";
import { lastChange } from "@/lib/admin/last-change";
import { options } from "@/lib/admin/options";
import { requireRole } from "@/lib/admin/session";

export const metadata: Metadata = { title: "עריכה" };

export default async function ItemPage({ params, searchParams }: PageProps<"/admin/catalog/[kind]/[id]">) {
  await requireRole("admin");
  const { kind, id } = await params;
  if (!isKind(kind)) notFound();
  const isNew = id === "new";
  const found = isNew ? undefined : await getItem(kind, id);
  if (!isNew && !found) notFound();
  const draft = found ?? emptyItem;
  const { categories, brands, groups } = await options();
  const { version, undo } = isNew ? { version: "new", undo: undefined } : await lastChange(kind, id);
  const saved = (await searchParams).saved !== undefined;
  return (
    <>
      <Link href={`/admin/catalog?tab=${kind}`} className="mb-2 inline-block text-sm font-bold underline">לכל הרשימה</Link>
      <PageTitle
        title={isNew ? `הוספת ${kinds[kind]}` : draft.nameHe}
        about={kind === "categories" ? "קטגוריה מופיעה בתפריט, בדף הבית ובדף משלה." : kind === "brands" ? "יצרן מופיע בדפי הקטגוריות שיש לו בהן דגמים." : "לדגם יש דף משלו, תחת היצרן שלו."}
      />
      <ItemEditor key={`${kind}/${id}`} kind={kind} initial={draft} current={found?.current} categories={categories} brands={brands} groups={groups} version={version} undo={undo} first={saved ? { ok: true, message: "נשמר ומופיע באתר" } : undefined} />
    </>
  );
}
