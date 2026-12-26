/** The two users every installation has, made from the environment settings at the first log-in attempt. */
import "server-only";
import { randomUUID } from "node:crypto";
import { adminPool } from "./db";
import { MAX_PASSWORD, MIN_PASSWORD, roleNames, type Role } from "./roles";

const ready: { username: Role; setting: string }[] = [
  { username: "admin", setting: "ADMIN_PASSWORD" },
  { username: "supplier", setting: "SUPPLIER_PASSWORD" },
];

/** Each is made once: a later change of password, role or block stays, and a removed one stays removed. */
export async function createReadyUsers(hash: (password: string) => Promise<string>) {
  const made = new Set((await adminPool().query("SELECT username FROM ready_users")).rows.map((r) => r.username));
  for (const { username, setting } of ready) {
    const password = process.env[setting] ?? "";
    if (made.has(username) || password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) continue;
    const hashed = await hash(password);
    const client = await adminPool().connect();
    try {
      await client.query("BEGIN");
      // Of two requests at once, only the one that gets this row makes the user.
      const mine = await client.query("INSERT INTO ready_users (username) VALUES ($1) ON CONFLICT DO NOTHING RETURNING username", [username]);
      if (mine.rowCount) {
        const user = await client.query(
          `INSERT INTO users (id, name, email, email_verified, username, role) VALUES ($1, $2, $3, true, $4, $5)
           ON CONFLICT DO NOTHING RETURNING id`,
          [randomUUID(), roleNames[username], `${username}@users.invalid`, username, username],
        );
        if (user.rowCount) {
          const { id } = user.rows[0];
          await client.query("INSERT INTO accounts (id, user_id, account_id, provider_id, password) VALUES ($1, $2, $2, 'credential', $3)", [randomUUID(), id, hashed]);
        }
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }
}
