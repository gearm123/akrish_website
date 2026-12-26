import Link from "next/link";
import { ActivityList } from "@/components/panel/ActivityList";
import { PageTitle } from "@/components/panel/PageTitle";
import { activity } from "@/lib/admin/activity";
import { productFigures } from "@/lib/admin/product-figures";
import { requireRole } from "@/lib/admin/session";

export default async function AdminHome() {
  const admin = await requireRole("admin");
  const [products, recent] = await Promise.all([productFigures(), activity(6)]);
  const figures = [
    ["מוצרים שמופיעים באתר", products.visible, "visible"],
    ["מוצרים מוסתרים", products.hidden, "hidden"],
    ["מוצרים בלי תמונה משלהם", products.noPicture, "nopicture"],
    ["מוצרים בלי מחיר", products.noPrice, "noprice"],
  ] as const;
  const cards = [
    ["/admin/products?task=price", "שינוי מחיר", "לעדכן כמה מוצר עולה."],
    ["/admin/products/new", "הוספת מוצר", "מוצר חדש עם שם, מחיר ותמונות."],
    ["/admin/products?task=pictures", "העלאת תמונות", "מהמחשב או מהטלפון."],
    ["/admin/products?task=hide", "הסתרת מוצר", "להוריד מהאתר בלי למחוק."],
  ] as const;
  return (
    <>
      <PageTitle title={`שלום, ${admin.name}`} about="מכאן מנהלים את האתר. המסך הזה רק בשבילכם ולא מופיע באתר." />
      <ul className="grid gap-3 sm:grid-cols-2">
        {cards.map(([href, title, text]) => (
          <li key={href}>
            <Link href={href} className="card block h-full p-6 hover:border-ink">
              <span className="block text-xl font-black">{title}</span>
              <span className="mt-1 block text-muted">{text}</span>
            </Link>
          </li>
        ))}
      </ul>
      <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {figures.map(([label, value, show]) => (
          <li key={label}>
            <Link href={`/admin/products?show=${show}`} className="card block h-full p-4 hover:border-ink">
              <span className="block text-sm text-muted">{label}</span>
              <span className="block text-3xl font-black">{value}</span>
            </Link>
          </li>
        ))}
      </ul>
      <section className="card mt-4">
        <div className="flex items-center justify-between gap-3 border-b border-line p-4">
          <h2 className="font-black">השינויים האחרונים</h2>
          <Link href="/admin/activity" className="text-sm font-bold underline">לכל השינויים</Link>
        </div>
        <ActivityList entries={recent} />
      </section>
    </>
  );
}
