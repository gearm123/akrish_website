import type { Metadata } from "next";
import Link from "next/link";
import { ActivityList } from "@/components/panel/ActivityList";
import { PageTitle } from "@/components/panel/PageTitle";
import { activity } from "@/lib/admin/activity";
import { requireRole } from "@/lib/admin/session";

export const metadata: Metadata = { title: "מה קרה לאחרונה" };
const PAGE = 50;

export default async function ActivityPage({ searchParams }: PageProps<"/admin/activity">) {
  await requireRole("admin");
  const { before } = await searchParams;
  const entries = await activity(PAGE + 1, typeof before === "string" ? before : undefined);
  const shown = entries.slice(0, PAGE);
  return (
    <>
      <PageTitle title="מה קרה לאחרונה" about="כאן רואים מי נכנס ומה שונה, ואפשר לבטל את השינוי האחרון של כל דבר. הרשימה לא מופיעה באתר." />
      <section className="card">
        <ActivityList entries={shown} addresses />
      </section>
      <div className="mt-4 flex gap-2">
        {before !== undefined && <Link href="/admin/activity" className="btn">לחדשים ביותר</Link>}
        {entries.length > PAGE && <Link href={`/admin/activity?before=${shown[PAGE - 1].id}`} className="btn">ישנים יותר</Link>}
      </div>
    </>
  );
}
