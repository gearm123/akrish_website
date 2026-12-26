"use client";
import { homeOf, isRole } from "@/lib/admin/roles";
import { Field, Form } from "./Form";
import { post } from "./post";

export function LoginForm() {
  return (
    <Form
      button="כניסה"
      send={async ({ email, password }) => {
        const { data, error } = await post("sign-in/email", { email, password });
        if (error) return error;
        const role = data?.user?.role;
        // A whole new page, so nothing of the last user stays.
        window.location.replace(isRole(role) ? homeOf(role) : "/login");
      }}
    >
      <Field label="דוא״ל" name="email" type="email" dir="ltr" autoComplete="username" />
      <Field label="סיסמה" name="password" type="password" dir="ltr" autoComplete="current-password" />
    </Form>
  );
}
