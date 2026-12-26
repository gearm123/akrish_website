import type { Metadata } from "next";
import { LogoutButton } from "@/components/panel/LogoutButton";
import { PanelLogo } from "@/components/panel/PanelLogo";
import { requireRole } from "@/lib/admin/session";

export const metadata: Metadata = { title: "ספק" };

export default async function SupplierPage() {
  const who = await requireRole("supplier");
  return (
    <>
      <header className="on-dark flex items-center justify-between gap-3 bg-ink px-4 py-3 text-white">
        <PanelLogo />
        <div className="flex min-w-0 items-center gap-3">
          <span className="truncate font-bold">{who.name}</span>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto max-w-xl px-4 py-12">
        <div className="card p-8 text-center">
          <h1 className="text-xl font-black">המסך בהכנה</h1>
          <p className="mt-2 text-muted">כאן יהיה המסך של הספק. הוא לא מופיע באתר.</p>
        </div>
      </main>
    </>
  );
}
