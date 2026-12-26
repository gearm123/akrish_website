import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/panel/AuthCard";
import { LoginForm } from "@/components/panel/LoginForm";
import { homeOf } from "@/lib/admin/roles";
import { viewer } from "@/lib/admin/session";

export const metadata: Metadata = { title: "התחברות" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const who = await viewer();
  if (who) redirect(homeOf(who.role));
  const passwordSet = (await searchParams).set !== undefined;
  return (
    <AuthCard title="התחברות">
      {passwordSet && <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-900">הסיסמה נשמרה. אפשר להתחבר.</p>}
      <LoginForm />
      <p className="mt-4 text-sm text-muted">שכחתם סיסמה? בקשו מהמנהל קישור חדש.</p>
    </AuthCard>
  );
}
