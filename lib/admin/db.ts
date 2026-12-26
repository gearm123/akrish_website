/** The connection for users, sessions and the activity log. Public pages never come here. */
import "server-only";
import { getDatabase } from "@netlify/database";
import type { Pool } from "pg";

let pool: Pool | undefined;

export function adminPool(): Pool {
  if (!pool) {
    pool = getDatabase().pool as unknown as Pool;
    // An idle connection the sleeping database closed must not end the process.
    pool.on("error", (error) => console.error(error.message));
  }
  return pool;
}
