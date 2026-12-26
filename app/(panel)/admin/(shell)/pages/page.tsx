import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/panel/PageTitle";
import { pageScreens } from "@/lib/admin/screen-types";
import { requireRole } from "@/lib/admin/session";

export const metadata: Metadata = { title: "עמודים וטקסטים" };

export default async function PagesPage() {
  await requireRole("admin");
  return (
    <>
      <PageTitle title="עמודים וטקסטים" about="כל מה שכתוב באתר ואינו מוצר. בחרו מה לשנות." />
      <ul className="grid gap-3 sm:grid-cols-2">
        {pageScreens.map((screen) => (
          <li key={screen.id}>
            <Link href={`/admin/pages/${screen.id}`} className="card block h-full p-5 hover:border-ink">
              <span className="block text-lg font-black">{screen.title}</span>
              <span className="mt-1 block text-muted">{screen.about}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
