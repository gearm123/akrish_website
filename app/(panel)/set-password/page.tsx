import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AuthCard } from "@/components/panel/AuthCard";
import { SetPasswordForm } from "@/components/panel/SetPasswordForm";
import { getAuth } from "@/lib/admin/auth";
import { linkOwner } from "@/lib/admin/users";

export const metadata: Metadata = { title: "בחירת סיסמה" };

export default async function SetPasswordPage({ searchParams }: PageProps<"/set-password">) {
  await connection();
  if (!getAuth()) notFound();
  const { token } = await searchParams;
  const owner = typeof token === "string" ? await linkOwner(token) : undefined;
  return (
    <AuthCard title="בחירת סיסמה">
      {owner ? (
        <SetPasswordForm token={token as string} email={owner.email} name={owner.name} />
      ) : (
        <>
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-900">הקישור פג תוקף או כבר נוצל. בקשו מהמנהל קישור חדש.</p>
          <Link href="/login" className="btn mt-4 w-full">למסך ההתחברות</Link>
        </>
      )}
    </AuthCard>
  );
}
