"use client";
import { homeOf, isRole } from "@/lib/admin/roles";
import { Field, Form } from "./Form";
import { post } from "./post";

export function LoginForm() {
  return (
    <Form
      button="כניסה"
      send={async ({ username, password }) => {
        const { data, error } = await post("sign-in/username", { username: username.trim(), password });
        if (error) return error;
        const role = data?.user?.role;
        // A whole new page, so nothing of the last user stays.
        window.location.replace(isRole(role) ? homeOf(role) : "/login");
      }}
    >
      <Field label="שם משתמש" name="username" dir="ltr" autoComplete="username" autoCapitalize="none" spellCheck={false} />
      <Field label="סיסמה" name="password" type="password" dir="ltr" autoComplete="current-password" />
    </Form>
  );
}
