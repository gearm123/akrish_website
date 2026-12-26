import type { Metadata } from "next";
import { ScreenPage } from "@/components/panel/ScreenPage";
import { requireRole } from "@/lib/admin/session";

export const metadata: Metadata = { title: "דף הבית" };

export default async function HomeScreenPage() {
  await requireRole("admin");
  return <ScreenPage id="home" />;
}
