import "server-only";
import { adminPool } from "./db";

/** The newest log entry of an item: a version for its form, and whether it can be undone. */
export async function lastChange(type: string, id: string): Promise<{ version: string; undo?: string }> {
  const { rows } = await adminPool().query("SELECT id::text, before IS NOT NULL AS undoable FROM activity_log WHERE item_type = $1 AND item_id = $2 ORDER BY id DESC LIMIT 1", [type, id]);
  return { version: rows[0]?.id ?? "0", undo: rows[0]?.undoable ? rows[0].id : undefined };
}
