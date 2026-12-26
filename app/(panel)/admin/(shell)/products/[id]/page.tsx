import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/panel/PageTitle";
import { ProductEditor } from "@/components/panel/ProductEditor";
import { Invalid } from "@/lib/admin/changes";
import { lastChange } from "@/lib/admin/last-change";
import { options } from "@/lib/admin/options";
import { getDraft, productTypes, type ProductDraft } from "@/lib/admin/products";
import { requireRole } from "@/lib/admin/session";

export const metadata: Metadata = { title: "מוצר" };

/** `/admin/products/new` adds one. */
export default async function ProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  await requireRole("admin");
  const { id } = await params;
  const isNew = id === "new";
  const { categories, brands, models, colours, styles, materials, finishes, counts, shownPicture } = await options();
  const choices = { categories, brands, models, colours, styles, materials, finishes, counts };
  const all = (list: [string, string][]) => list.map(([value]) => value);
  const found = isNew
    ? undefined
    : await getDraft(id).catch((error) => {
        if (error instanceof Invalid) notFound();
        throw error;
      });
  const draft: ProductDraft = found ?? {
    nameHe: "", nameEn: "", descriptionHe: "", descriptionEn: "", seoTitleHe: "", seoTitleEn: "", seoDescriptionHe: "", seoDescriptionEn: "",
    categoryId: "", type: "set", style: "", brandId: "", general: false, modelIds: [], versions: "", confirmVersion: false, years: "",
    materialIds: all(choices.materials), finishIds: all(choices.finishes), price: "", separatePrices: false, variants: [], choices: [], pictures: [], visible: true, position: 1,
  };
  const { version, undo } = isNew ? { version: "new", undo: undefined } : await lastChange("product", id);
  const saved = (await searchParams).saved !== undefined;
  return (
    <>
      <Link href="/admin/products" className="mb-2 inline-block text-sm font-bold underline">לכל המוצרים</Link>
      <PageTitle title={isNew ? "הוספת מוצר" : draft.nameHe} about={isNew ? "מוצר חדש מקבל כתובת דף משלו ומופיע באתר אחרי שמירה." : "כאן משנים את כל מה שמופיע בדף המוצר ובמקומות שבהם הוא מוצג באתר."}>
        {found && draft.visible && <a href={`/kits/${found.slug}`} target="_blank" rel="noopener" className="btn">לצפייה באתר</a>}
      </PageTitle>
      <ProductEditor
        key={id}
        // Only for a product that has no picture of its own.
        current={found && !found.pictures.length && !found.variants.some((v) => v.image && !v.image.startsWith("/images/kit-")) ? shownPicture(id) : undefined}
        initial={draft}
        choices={{ ...choices, types: Object.entries(productTypes) }}
        version={version}
        undo={undo}
        first={saved && found ? { ok: true, message: draft.visible ? "נשמר ומופיע באתר" : "נשמר. המוצר מוסתר ולא מופיע באתר", url: draft.visible ? `/kits/${found.slug}` : undefined } : undefined}
      />
    </>
  );
}
