/** Where the "עריכה" buttons of the public site lead: from a page's address to its edit screen. */
import { redirect } from "next/navigation";
import { adminPool } from "@/lib/admin/db";
import { requireRole } from "@/lib/admin/session";

export default async function Go({ searchParams }: PageProps<"/admin/go">) {
  await requireRole("admin");
  const { product, category } = await searchParams;
  const find = async (table: "products" | "categories", slug: string) => (await adminPool().query(`SELECT id FROM ${table} WHERE slug = $1`, [slug])).rows[0]?.id as string | undefined;
  if (typeof product === "string") {
    const id = await find("products", product);
    if (id) redirect(`/admin/products/${id}`);
  }
  if (typeof category === "string") {
    const id = await find("categories", category);
    if (id) redirect(`/admin/catalog/categories/${id}`);
  }
  redirect("/admin");
}
