"use server";
/** Each action checks the role itself: it can be called without the page. */
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { requireRole } from "@/lib/admin/session";
import { AdminError, createLink, createUser, removeUser, setBlocked, setRole, type Actor, type Problem } from "@/lib/admin/users";

export type State = { done?: string; error?: string; link?: { name: string; url: string } };

const problems: Record<Problem, string> = {
  invalid: "בדקו את השם וכתובת הדוא״ל.",
  taken: "כבר יש משתמש עם כתובת הדוא״ל הזו.",
  missing: "המשתמש לא נמצא.",
  blocked: "המשתמש חסום. הסירו את החסימה לפני יצירת קישור.",
  "last-admin": "זהו המנהל הפעיל האחרון: אי אפשר לחסום, להסיר או להפוך אותו לספק.",
};

async function linkFor(admin: Actor, userId: string) {
  const { name, path } = await createLink(admin, userId);
  const asked = await headers();
  const host = asked.get("x-forwarded-host") ?? asked.get("host");
  return { name, url: `${asked.get("x-forwarded-proto") ?? "http"}://${host}${path}` };
}

async function asAdmin(run: (admin: Actor) => Promise<State>): Promise<State> {
  const admin = await requireRole("admin");
  try {
    const state = await run(admin);
    revalidatePath("/admin/users");
    return state;
  } catch (error) {
    if (error instanceof AdminError) return { error: problems[error.problem] };
    console.error(error);
    return { error: "הפעולה נכשלה. נסו שוב." };
  }
}

const id = (form: FormData) => String(form.get("id") ?? "");

export async function addUser(_: State, form: FormData) {
  return asAdmin(async (admin) => {
    const userId = await createUser(admin, { name: form.get("name"), email: form.get("email"), role: form.get("role") });
    return { done: "המשתמש נוסף.", link: await linkFor(admin, userId) };
  });
}

export async function makeLink(_: State, form: FormData) {
  return asAdmin(async (admin) => ({ link: await linkFor(admin, id(form)) }));
}

export async function changeBlock(_: State, form: FormData) {
  return asAdmin(async (admin) => {
    const block = form.get("block") === "true";
    await setBlocked(admin, id(form), block);
    return { done: block ? "המשתמש נחסם ונותק מכל המכשירים." : "החסימה הוסרה." };
  });
}

export async function changeRole(_: State, form: FormData) {
  return asAdmin(async (admin) => {
    await setRole(admin, id(form), form.get("role"));
    return { done: "התפקיד שונה." };
  });
}

export async function deleteUser(_: State, form: FormData) {
  return asAdmin(async (admin) => {
    await removeUser(admin, id(form));
    return { done: "המשתמש הוסר." };
  });
}
