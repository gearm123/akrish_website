import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ScreenPage } from "@/components/panel/ScreenPage";
import { pageScreens } from "@/lib/admin/screen-types";
import { requireRole } from "@/lib/admin/session";

export const metadata: Metadata = { title: "עמודים וטקסטים" };

export default async function TextScreenPage({ params }: PageProps<"/admin/pages/[screen]">) {
  await requireRole("admin");
  const { screen } = await params;
  const found = pageScreens.find((s) => s.id === screen);
  if (!found) notFound();
  return <ScreenPage id={found.id} back />;
}
