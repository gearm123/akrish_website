/**
 * Every change of content goes through here: one transaction, checked that the site can still be
 * built from it, logged with what it replaced, then published. Table and column names come from
 * our own code, never from a request.
 */
import "server-only";
import { createHash } from "node:crypto";
import type { PoolClient } from "pg";
import { publish } from "../content/publish";
import { fromRows, required, tableNames, tables, type Row, type Rows, type TableName } from "../content/tables";
import type { Action } from "./activity";
import { adminPool } from "./db";
import { describe, type Names } from "./diff";
import type { Actor } from "./users";

/** Rows of one table. With `columns`, only those are put back; without, the rows are replaced whole. */
export type Part = { table: TableName; where: Record<string, unknown>; columns?: string[] };
type Snapshot = Part & { rows: Row[] };

/** An entry the admin can be told, by field. */
export class Invalid extends Error {
  constructor(public fields: Record<string, string>) {
    super(Object.values(fields)[0]);
  }
}

const isJson = (table: TableName, column: string) => String((tables[table].columns as Record<string, string>)[column] ?? "").startsWith("json");
const value = (table: TableName, column: string, v: unknown) => (v === undefined || v === null ? null : isJson(table, column) ? JSON.stringify(v) : v);

function conditions(where: Record<string, unknown>, from = 1) {
  const columns = Object.keys(where);
  return {
    sql: columns.length ? ` WHERE ${columns.map((c, i) => (Array.isArray(where[c]) ? `${c} = ANY($${from + i})` : `${c} = $${from + i}`)).join(" AND ")}` : "",
    values: Object.values(where),
  };
}

export async function select(client: PoolClient, table: TableName, where: Record<string, unknown> = {}): Promise<Row[]> {
  const { sql, values } = conditions(where);
  return (await client.query(`SELECT * FROM ${table}${sql} ORDER BY sort_order, ${tables[table].key.join(", ")}`, values)).rows;
}

export async function insert(client: PoolClient, table: TableName, row: Row) {
  const columns = Object.keys(row).filter((c) => c !== "updated_at");
  await client.query(`INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map((_, i) => `$${i + 1}`).join(", ")})`, columns.map((c) => value(table, c, row[c])));
}

export async function update(client: PoolClient, table: TableName, where: Record<string, unknown>, values: Row) {
  const columns = Object.keys(values);
  const found = conditions(where, columns.length + 1);
  await client.query(`UPDATE ${table} SET ${columns.map((c, i) => `${c} = $${i + 1}`).join(", ")}${found.sql}`, [...columns.map((c) => value(table, c, values[c])), ...found.values]);
}

export async function remove(client: PoolClient, table: TableName, where: Record<string, unknown>) {
  const { sql, values } = conditions(where);
  await client.query(`DELETE FROM ${table}${sql}`, values);
}

/** The order the given rows now have, handed out again in the order asked. */
export async function reorder(client: PoolClient, table: TableName, ids: string[]) {
  const places = (await select(client, table, { id: ids })).map((r) => r.sort_order as number);
  if (places.length !== ids.length) throw new Invalid({ order: "הרשימה השתנתה בינתיים. רעננו את הדף ונסו שוב." });
  // Equal places would leave the order to chance.
  for (let i = 1; i < places.length; i++) places[i] = Math.max(places[i], places[i - 1] + 1);
  for (const [i, id] of ids.entries()) await update(client, table, { id }, { sort_order: places[i] });
}

async function take(client: PoolClient, parts: Part[]): Promise<Snapshot[]> {
  const found = [];
  for (const part of parts) found.push({ ...part, rows: await select(client, part.table, part.where) });
  return found;
}

async function putBack(client: PoolClient, snapshots: Snapshot[]) {
  for (const { table, where, columns, rows } of snapshots) {
    if (columns) {
      for (const row of rows) await update(client, table, Object.fromEntries(tables[table].key.map((k) => [k, row[k]])), Object.fromEntries(columns.map((c) => [c, row[c]])));
    } else {
      await remove(client, table, where);
      for (const row of rows) await insert(client, table, row);
    }
  }
}

/** Names of what a row points at, for the log. */
async function namesOf(client: PoolClient): Promise<Names> {
  const { rows } = await client.query(
    `SELECT id, name_he FROM categories UNION ALL SELECT id, name_he FROM brands UNION ALL SELECT id, name_he FROM models UNION ALL SELECT id, name_he FROM colours
     UNION ALL SELECT 'catalog:' || catalog_id, name_he FROM products WHERE catalog_id IS NOT NULL`,
  );
  return new Map(rows.map((r) => [r.id as string, r.name_he as string]));
}

/** What the rows of a change hold, apart from their places, which other changes move about. */
function fingerprint(snapshots: Snapshot[]) {
  const held = snapshots.filter((s) => !s.columns).map(({ table, rows }) => [table, rows.map((row) => ({ ...row, updated_at: undefined, sort_order: undefined }))]);
  return createHash("sha256").update(JSON.stringify(held)).digest("hex").slice(0, 16);
}

/** Refuses what would leave nothing to show. */
async function stillBuilds(client: PoolClient) {
  const rows = {} as Rows;
  for (const name of tableNames) rows[name] = await select(client, name);
  const empty = required.filter((name) => !rows[name].some((r) => r.visible !== false));
  if (empty.length) throw new Invalid({ visible: "אי אפשר: לא יישאר באתר מה להציג." });
  fromRows(rows);
}

async function inTransaction<T>(run: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await adminPool().connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(7003)");
    const result = await run(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

/** Whether the change is on the site yet; it is saved either way. */
async function show() {
  try {
    const done = await publish();
    if (!done.ok) console.error(done.reason);
    return done.ok;
  } catch (error) {
    console.error(error);
    return false;
  }
}

type What = { action: Action; type: string; id: string; name: string };

export async function change<T>(actor: Actor, run: (client: PoolClient, log: (what: What, parts: Part[]) => Promise<void>) => Promise<T>) {
  const result = await inTransaction(async (client) => {
    let entry: { what: What; before: Snapshot[] } | undefined;
    // Called before writing: what, and which rows the writing touches.
    const done = await run(client, async (what, parts) => void (entry = { what, before: await take(client, parts) }));
    await stillBuilds(client);
    const { what, before } = entry!;
    const after = await take(client, before.map(({ table, where, columns }) => ({ table, where, columns })));
    const lines = what.action === "item_saved" || what.action === "order_changed" ? describe(before, after, await namesOf(client)) : [];
    await client.query("INSERT INTO activity_log (action, actor_id, actor_name, target_id, target_name, item_type, item_id, before, changes, after_hash) VALUES ($1, $2, $3, $4, $5, $6, $4, $7, $8, $9)", [
      what.action, actor.id, actor.name, what.id, what.name.slice(0, 200), what.type, JSON.stringify(before), JSON.stringify(lines), fingerprint(after),
    ]);
    return done;
  });
  return { result, shown: await show() };
}

/** Only the last change of an item can be undone, and undoing is not itself undone. */
export async function undo(actor: Actor, logId: string) {
  const entry = await inTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT a.item_type, a.item_id, a.target_name, a.before, a.after_hash FROM activity_log a
       WHERE a.id = $1 AND a.before IS NOT NULL
         AND NOT EXISTS (SELECT 1 FROM activity_log b WHERE b.item_type = a.item_type AND b.item_id = a.item_id AND b.id > a.id)`,
      [/^\d{1,18}$/.test(logId) ? logId : 0],
    );
    if (!rows[0]) throw new Invalid({ undo: "אי אפשר לבטל: היה שינוי חדש יותר." });
    if (rows[0].after_hash && fingerprint(await take(client, rows[0].before)) !== rows[0].after_hash) {
      throw new Invalid({ undo: "אי אפשר לבטל: חלק מהדברים שונו אחר כך במסך אחר." });
    }
    await putBack(client, rows[0].before);
    await stillBuilds(client);
    await client.query("INSERT INTO activity_log (action, actor_id, actor_name, target_id, target_name, item_type, item_id) VALUES ('change_undone', $1, $2, $3, $4, $5, $3)", [
      actor.id, actor.name, rows[0].item_id, rows[0].target_name, rows[0].item_type,
    ]);
    return rows[0];
  });
  return { shown: await show(), type: entry.item_type as string, id: entry.item_id as string };
}

