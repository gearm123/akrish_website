import "server-only";
import { adminPool } from "./db";

export const actions = {
  login: "כניסה",
  login_failed: "ניסיון כניסה שלא הצליח",
  logout: "יציאה",
  password_set: "הוחלפה סיסמה",
  user_created: "נוסף משתמש",
  user_blocked: "משתמש נחסם",
  user_unblocked: "חסימה הוסרה",
  role_changed: "תפקיד שונה",
  user_removed: "משתמש הוסר",
  item_saved: "נשמר שינוי",
  item_added: "נוסף",
  item_duplicated: "שוכפל",
  item_deleted: "נמחק",
  order_changed: "שונה הסדר",
  change_undone: "בוטל שינוי",
} as const;
export type Action = keyof typeof actions;

type Person = { id?: string; name?: string };
export type Entry = { id: string; at: Date; action: Action; actorName: string | null; targetName: string | null; ip: string | null; undoable: boolean; changes: string[] | null };

export async function record(action: Action, { actor, target, ip, changes }: { actor?: Person; target?: Person; ip?: string; changes?: string[] } = {}) {
  try {
    await adminPool().query("INSERT INTO activity_log (action, actor_id, actor_name, target_id, target_name, ip, changes) VALUES ($1, $2, $3, $4, $5, $6, $7)", [
      action, actor?.id ?? null, actor?.name ?? null, target?.id ?? null, target?.name?.slice(0, 200) ?? null, ip ?? null, changes ? JSON.stringify(changes) : null,
    ]);
  } catch (error) {
    // What was done is done; a lost line in the log must not report it as failed.
    console.error(error);
  }
}

/** Newest first; `before` is the id the previous page ended with. */
export async function activity(limit: number, before?: string): Promise<Entry[]> {
  const { rows } = await adminPool().query(
    `SELECT a.id, a.at, a.action, a.actor_name AS "actorName", a.target_name AS "targetName", a.ip, a.changes,
       a.before IS NOT NULL AND NOT EXISTS (SELECT 1 FROM activity_log b WHERE b.item_type = a.item_type AND b.item_id = a.item_id AND b.id > a.id) AS undoable
     FROM activity_log a WHERE $2::bigint IS NULL OR a.id < $2::bigint ORDER BY a.id DESC LIMIT $1`,
    [limit, before && /^\d{1,18}$/.test(before) ? before : null],
  );
  return rows;
}
