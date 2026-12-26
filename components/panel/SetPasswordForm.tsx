"use client";
import { MIN_PASSWORD } from "@/lib/admin/roles";
import { Field, Form } from "./Form";
import { post } from "./post";

export function SetPasswordForm({ token, email, name }: { token: string; email: string; name: string }) {
  return (
    <Form
      button="שמירת הסיסמה"
      send={async ({ password, again }) => {
        if (password !== again) return "שתי הסיסמאות אינן זהות.";
        const { error } = await post("reset-password", { token, newPassword: password });
        if (error) return error;
        window.location.replace("/login?set");
      }}
    >
      <p className="text-sm text-muted">{name}, בחרו סיסמה לחשבון <bdi dir="ltr">{email}</bdi>. לפחות {MIN_PASSWORD} תווים.</p>
      <input type="hidden" name="username" autoComplete="username" value={email} />
      <Field label="סיסמה חדשה" name="password" type="password" dir="ltr" autoComplete="new-password" minLength={MIN_PASSWORD} />
      <Field label="הסיסמה שוב" name="again" type="password" dir="ltr" autoComplete="new-password" minLength={MIN_PASSWORD} />
    </Form>
  );
}
