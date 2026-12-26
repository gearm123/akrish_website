"use server";
/** Every change of content from the admin. Each checks the role itself. */
import { revalidatePath } from "next/cache";
import { Invalid, undo } from "@/lib/admin/changes";
import { saveItem, saveList, type ItemKind } from "@/lib/admin/items";
import { deleteProduct, duplicateProduct, quickSave, saveProduct } from "@/lib/admin/products";
import { isScreen } from "@/lib/admin/screen-types";
import { saveScreen } from "@/lib/admin/screens";
import { requireRole } from "@/lib/admin/session";
import type { Actor } from "@/lib/admin/users";

export type Result = { ok: boolean; message: string; fields?: Record<string, string>; url?: string; id?: string };

const late = "נשמר, אבל עוד לא מופיע באתר. לחצו שוב על שמירה בעוד דקה.";
const saved = (shown: boolean, url?: string, message = "נשמר ומופיע באתר"): Result => (shown ? { ok: true, message, url } : { ok: false, message: late });

async function asAdmin(run: (admin: Actor) => Promise<Result>): Promise<Result> {
  const admin = await requireRole("admin");
  try {
    const result = await run(admin);
    revalidatePath("/admin", "layout");
    return result;
  } catch (error) {
    if (error instanceof Invalid) return { ok: false, message: error.message, fields: error.fields };
    console.error(error);
    return { ok: false, message: "השמירה לא הצליחה. שום דבר לא השתנה. נסו שוב." };
  }
}

export async function saveProductAction(draft: unknown) {
  return asAdmin(async (admin) => {
    const { result, shown } = await saveProduct(admin, draft);
    const visible = (draft as { visible?: boolean }).visible;
    const done = saved(shown, visible ? `/kits/${result.slug}` : undefined, visible ? undefined : "נשמר. המוצר מוסתר ולא מופיע באתר");
    return { ...done, id: result.id };
  });
}

export async function quickSaveAction(lines: unknown) {
  return asAdmin(async (admin) => saved(await quickSave(admin, lines), "/"));
}

export async function duplicateAction(id: string) {
  return asAdmin(async (admin) => {
    const { result } = await duplicateProduct(admin, String(id));
    return { ok: true, message: "נוצר עותק מוסתר", id: result.id };
  });
}

export async function deleteAction(id: string) {
  return asAdmin(async (admin) => saved((await deleteProduct(admin, String(id))).shown, undefined, "המוצר נמחק מהאתר"));
}

export async function saveItemAction(kind: ItemKind, draft: unknown) {
  return asAdmin(async (admin) => {
    const { result, shown } = await saveItem(admin, kind, draft);
    const visible = (draft as { visible?: boolean }).visible;
    const url = !visible ? undefined : kind === "categories" ? `/${result.slug}` : "/";
    return { ...saved(shown, url, visible ? undefined : "נשמר. מוסתר ולא מופיע באתר"), id: result.id };
  });
}

export async function saveListAction(kind: ItemKind, lines: unknown) {
  return asAdmin(async (admin) => saved((await saveList(admin, kind, lines)).shown, "/"));
}

export async function saveScreenAction(id: string, input: unknown) {
  return asAdmin(async (admin) => {
    if (!isScreen(id)) throw new Invalid({ form: "מסך לא מוכר" });
    return saved((await saveScreen(admin, id, input)).shown, "/");
  });
}

export async function undoAction(logId: string) {
  return asAdmin(async (admin) => saved((await undo(admin, String(logId))).shown, undefined, "השינוי בוטל, והאתר עודכן"));
}
