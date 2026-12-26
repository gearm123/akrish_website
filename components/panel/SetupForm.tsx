"use client";
import { MIN_PASSWORD } from "@/lib/admin/roles";
import { Field, Form } from "./Form";
import { post } from "./post";

export function SetupForm() {
  return (
    <Form
      button="יצירת מנהל"
      send={async ({ code, name, email, password, again }) => {
        if (password !== again) return "שתי הסיסמאות אינן זהות.";
        const { error } = await post("setup-admin", { code, name, email, password });
        if (error) return error;
        const signedIn = await post("sign-in/email", { email, password });
        window.location.replace(signedIn.error ? "/login" : "/admin");
      }}
    >
      <Field label="קוד הקמה" name="code" type="password" dir="ltr" autoComplete="off" />
      <Field label="שם" name="name" autoComplete="name" minLength={2} />
      <Field label="דוא״ל" name="email" type="email" dir="ltr" autoComplete="username" />
      <Field label={`סיסמה (לפחות ${MIN_PASSWORD} תווים)`} name="password" type="password" dir="ltr" autoComplete="new-password" minLength={MIN_PASSWORD} />
      <Field label="הסיסמה שוב" name="again" type="password" dir="ltr" autoComplete="new-password" minLength={MIN_PASSWORD} />
    </Form>
  );
}
