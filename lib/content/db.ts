/** Reads the whole content from Netlify Database. Never called while serving a page. */
import { getDatabase } from "@netlify/database";
import { fromRows, required, tableNames, tables, type Rows } from "./tables";
import type { Content } from "./types";

export type DatabaseContent = { status: "ok"; content: Content } | { status: "missing" | "empty" | "down"; reason: string };

const TIMEOUT_MS = 20_000;

export async function readDatabase(): Promise<DatabaseContent> {
  if (!process.env.NETLIFY_DB_URL) return { status: "missing", reason: "NETLIFY_DB_URL is not set" };
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      read(),
      new Promise<never>((_, reject) => (timer = setTimeout(() => reject(new Error(`No answer in ${TIMEOUT_MS / 1000}s`)), TIMEOUT_MS))),
    ]);
  } catch (error) {
    const { code, message } = error as { code?: string; message: string };
    // Postgres: no such table, or no such column.
    return { status: code === "42P01" || code === "42703" ? "missing" : "down", reason: message || String(code) };
  } finally {
    clearTimeout(timer);
  }
}

async function read(): Promise<DatabaseContent> {
  // One of two drivers' pools; both are used the same way.
  const pool = getDatabase().pool as import("pg").Pool;
  try {
    const client = await pool.connect();
    try {
      // One moment's view, however many tables.
      await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
      const rows = {} as Rows;
      for (const name of tableNames) {
        rows[name] = (await client.query(`SELECT * FROM ${name} ORDER BY sort_order, ${tables[name].key.join(", ")}`)).rows;
      }
      await client.query("COMMIT");
      const empty = required.filter((name) => !rows[name].some((row) => row.visible !== false));
      return empty.length ? { status: "empty", reason: `Nothing to show in: ${empty.join(", ")}` } : { status: "ok", content: fromRows(rows) };
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}
