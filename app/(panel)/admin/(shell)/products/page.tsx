import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/panel/PageTitle";
import { ProductList } from "@/components/panel/ProductList";
import { listProducts, productTypes } from "@/lib/admin/products";
import { options } from "@/lib/admin/options";
import { requireRole } from "@/lib/admin/session";

export const metadata: Metadata = { title: "מוצרים" };

/** What each card of the home page opens: the same list, introduced for the task. */
const tasks: Record<string, { title: string; about: string; anchor: string }> = {
  price: { title: "שינוי מחיר", about: "כתבו מחיר חדש ליד המוצר ולחצו שמירה. המחיר מופיע בדף המוצר וברשימות באתר.", anchor: "#price" },
  pictures: { title: "העלאת תמונות", about: "בחרו מוצר כדי להעלות לו תמונות. הן מופיעות בדף המוצר וברשימות באתר.", anchor: "#pictures" },
  hide: { title: "הסתרת מוצר", about: "הורידו את הסימון ליד המוצר ולחצו שמירה. מוצר מוסתר לא מופיע באתר.", anchor: "" },
};

export default async function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireRole("admin");
  const { task, show, deleted } = await searchParams;
  const { categories, brands, shownPicture } = await options();
  const products = await listProducts(shownPicture);
  const intro = tasks[String(task)] ?? { title: "מוצרים", about: "כל מה שנמכר באתר: מחירים, תמונות, ומה מופיע ומה מוסתר.", anchor: "" };
  return (
    <>
      <PageTitle title={intro.title} about={intro.about}>
        <Link href="/admin/products/new" className="btn btn-primary">הוספת מוצר</Link>
      </PageTitle>
      {deleted !== undefined && <p role="status" className="mb-3 rounded-lg border border-green-200 bg-green-50 p-3 text-sm font-bold text-green-900">המוצר נמחק. אפשר להחזיר אותו במסך ״מה קרה לאחרונה״.</p>}
      <ProductList
        key={String(task)}
        products={products}
        categories={categories}
        brands={brands}
        types={Object.entries(productTypes)}
        show={typeof show === "string" ? show : ""}
        anchor={intro.anchor}
      />
    </>
  );
}
