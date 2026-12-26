import type { Metadata } from "next";
import { ScreenPage } from "@/components/panel/ScreenPage";
import { requireRole } from "@/lib/admin/session";

export const metadata: Metadata = { title: "הגדרות" };

export default async function SettingsScreenPage() {
  await requireRole("admin");
  return <ScreenPage id="settings" />;
}
