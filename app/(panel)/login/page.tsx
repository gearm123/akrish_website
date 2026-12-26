import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/panel/AuthCard";
import { LoginForm } from "@/components/panel/LoginForm";
import { homeOf } from "@/lib/admin/roles";
import { viewer } from "@/lib/admin/session";

export const metadata: Metadata = { title: "התחברות" };

export default async function LoginPage() {
  const who = await viewer();
  if (who) redirect(homeOf(who.role));
  return (
    <AuthCard title="התחברות">
      <LoginForm />
      <p className="mt-4 text-sm text-muted">שכחתם סיסמה? בקשו מהמנהל סיסמה חדשה.</p>
    </AuthCard>
  );
}
