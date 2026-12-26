import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AuthCard } from "@/components/panel/AuthCard";
import { SetupForm } from "@/components/panel/SetupForm";
import { adminExists, getAuth, setupCode } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "הקמת מנהל ראשון" };

/** Exists only while there is no admin and ADMIN_SETUP_CODE is set. */
export default async function SetupPage() {
  await connection();
  if (!getAuth() || !setupCode() || (await adminExists())) notFound();
  return (
    <AuthCard title="הקמת מנהל ראשון">
      <SetupForm />
    </AuthCard>
  );
}
