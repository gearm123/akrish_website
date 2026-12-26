"use server";
/** Each action checks the role itself: it can be called without the page. */
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/admin/session";
import { MIN_PASSWORD } from "@/lib/admin/roles";
import { AdminError, createUser, removeUser, setBlocked, setPassword, setRole, type Actor, type Problem } from "@/lib/admin/users";

export type State = { done?: string; error?: string };

const problems: Record<Problem, string> = {
  invalid: "בדקו את השם ואת שם המשתמש (3 עד 30 אותיות באנגלית, ספרות, נקודה או קו תחתון).",
  password: `הסיסמה חייבת להיות באורך ${MIN_PASSWORD} תווים לפחות.`,
  taken: "שם המשתמש תפוס.",
  missing: "המשתמש לא נמצא.",
  "last-admin": "זהו המנהל הפעיל האחרון: אי אפשר לחסום, להסיר או להפוך אותו לספק.",
};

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
    await createUser(admin, { name: form.get("name"), username: form.get("username"), password: form.get("password"), role: form.get("role") });
    return { done: "המשתמש נוסף." };
  });
}

export async function changePassword(_: State, form: FormData) {
  return asAdmin(async (admin) => {
    await setPassword(admin, id(form), form.get("password"));
    return { done: "הסיסמה שונתה." };
  });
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
