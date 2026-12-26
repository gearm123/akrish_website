import Link from "next/link";
import { ActivityList } from "@/components/panel/ActivityList";
import { PageTitle } from "@/components/panel/PageTitle";
import { activity } from "@/lib/admin/activity";
import { requireRole } from "@/lib/admin/session";
import { listUsers } from "@/lib/admin/users";

export default async function AdminHome() {
  const admin = await requireRole("admin");
  const [users, recent] = await Promise.all([listUsers(), activity(6)]);
  const count = (test: (u: (typeof users)[number]) => boolean) => users.filter(test).length;
  const figures = [
    ["משתמשים פעילים", count((u) => u.status === "active" && u.hasPassword)],
    ["ממתינים לסיסמה", count((u) => u.status === "active" && !u.hasPassword)],
    ["חסומים", count((u) => u.status === "blocked")],
  ] as const;
  return (
    <>
      <PageTitle title={`שלום, ${admin.name}`} />
      <ul className="grid gap-3 sm:grid-cols-3">
        {figures.map(([label, value]) => (
          <li key={label}>
            <Link href="/admin/users" className="card block p-4 hover:border-ink">
              <span className="block text-sm text-muted">{label}</span>
              <span className="block text-3xl font-black">{value}</span>
            </Link>
          </li>
        ))}
      </ul>
      <section className="card mt-4">
        <div className="flex items-center justify-between gap-3 border-b border-line p-4">
          <h2 className="font-black">פעילות אחרונה</h2>
          <Link href="/admin/activity" className="text-sm font-bold underline">לכל היומן</Link>
        </div>
        <ActivityList entries={recent} />
      </section>
    </>
  );
}
