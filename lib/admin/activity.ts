import "server-only";
import { adminPool } from "./db";

export const actions = {
  admin_created: "הוקם מנהל ראשון",
  login: "התחברות",
  login_failed: "ניסיון התחברות שנכשל",
  logout: "התנתקות",
  password_set: "נקבעה סיסמה",
  user_created: "נוסף משתמש",
  link_created: "נוצר קישור לסיסמה",
  user_blocked: "משתמש נחסם",
  user_unblocked: "חסימה הוסרה",
  role_changed: "תפקיד שונה",
  user_removed: "משתמש הוסר",
} as const;
export type Action = keyof typeof actions;

type Person = { id?: string; name?: string };
export type Entry = { id: string; at: Date; action: Action; actorName: string | null; targetName: string | null; ip: string | null };

export async function record(action: Action, { actor, target, ip }: { actor?: Person; target?: Person; ip?: string } = {}) {
  try {
    await adminPool().query("INSERT INTO activity_log (action, actor_id, actor_name, target_id, target_name, ip) VALUES ($1, $2, $3, $4, $5, $6)", [
      action, actor?.id ?? null, actor?.name ?? null, target?.id ?? null, target?.name?.slice(0, 200) ?? null, ip ?? null,
    ]);
  } catch (error) {
    // What was done is done; a lost line in the log must not report it as failed.
    console.error(error);
  }
}

/** Newest first; `before` is the id the previous page ended with. */
export async function activity(limit: number, before?: string): Promise<Entry[]> {
  const { rows } = await adminPool().query(
    `SELECT id, at, action, actor_name AS "actorName", target_name AS "targetName", ip FROM activity_log
     WHERE $2::bigint IS NULL OR id < $2::bigint ORDER BY id DESC LIMIT $1`,
    [limit, before && /^\d{1,18}$/.test(before) ? before : null],
  );
  return rows;
}
