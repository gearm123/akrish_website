/** What an admin does to users. The callers check that it is an admin (lib/admin/session.ts). */
import "server-only";
import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import * as z from "zod";
import { record } from "./activity";
import { getAuth } from "./auth";
import { adminPool } from "./db";
import { isRole, MAX_PASSWORD, MIN_PASSWORD, type Role } from "./roles";

/** `session` is the one they are acting from. */
export type Actor = { id: string; name: string; session?: string };
export type UserRow = { id: string; name: string; username: string; role: Role; status: "active" | "blocked"; lastLoginAt: Date | null };

export type Problem = "invalid" | "password" | "taken" | "missing" | "last-admin";
export class AdminError extends Error {
  constructor(public problem: Problem) {
    super(problem);
  }
}

const auth = () => {
  const found = getAuth();
  if (!found) throw new Error("Login is not configured");
  return found;
};

export async function listUsers(): Promise<UserRow[]> {
  const { rows } = await adminPool().query(
    `SELECT id, name, username, role, status, last_login_at AS "lastLoginAt" FROM users ORDER BY created_at, id`,
  );
  return rows;
}

async function userById(id: string) {
  const { rows } = await adminPool().query("SELECT id, name, username, role, status FROM users WHERE id = $1", [id]);
  if (!rows[0]) throw new AdminError("missing");
  return rows[0] as Pick<UserRow, "id" | "name" | "username" | "role" | "status">;
}

const password = z.string().min(MIN_PASSWORD).max(MAX_PASSWORD);
const newUser = z.object({
  name: z.string().trim().min(2).max(80),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_.]{3,30}$/),
  role: z.enum(["admin", "supplier"]),
});

export async function createUser(actor: Actor, input: { name: unknown; username: unknown; password: unknown; role: unknown }) {
  const parsed = newUser.safeParse(input);
  if (!parsed.success) throw new AdminError("invalid");
  const chosen = password.safeParse(input.password);
  if (!chosen.success) throw new AdminError("password");
  const context = await auth().$context;
  const hash = await context.password.hash(chosen.data);
  const { name, username, role } = parsed.data;
  const id = randomUUID();
  const client = await adminPool().connect();
  try {
    await client.query("BEGIN");
    // The library wants an address; nothing is ever sent to it.
    const added = await client.query(
      "INSERT INTO users (id, name, email, email_verified, username, role) VALUES ($1, $2, $3, true, $4, $5) ON CONFLICT DO NOTHING",
      [id, name, `${id}@users.invalid`, username, role],
    );
    if (!added.rowCount) throw new AdminError("taken");
    await client.query("INSERT INTO accounts (id, user_id, account_id, provider_id, password) VALUES ($1, $2, $2, 'credential', $3)", [randomUUID(), id, hash]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
  await record("user_created", { actor, target: { id, name } });
  return id;
}

/** The user is signed out everywhere, except where an admin changing their own password is now. */
export async function setPassword(actor: Actor, userId: string, typed: unknown) {
  const chosen = password.safeParse(typed);
  if (!chosen.success) throw new AdminError("password");
  const user = await userById(userId);
  const context = await auth().$context;
  await context.internalAdapter.updatePassword(userId, await context.password.hash(chosen.data));
  await adminPool().query("DELETE FROM sessions WHERE user_id = $1 AND id <> $2", [userId, actor.session ?? ""]);
  await record("password_set", { actor, target: user });
}

/** Runs a change and undoes it if it leaves no admin who can log in. */
async function keepingAnAdmin(change: (client: PoolClient) => Promise<unknown>) {
  const client = await adminPool().connect();
  try {
    await client.query("BEGIN");
    // One such change at a time, or two could each leave the other's admin.
    await client.query("SELECT pg_advisory_xact_lock(7001)");
    await change(client);
    const { rows } = await client.query(
      `SELECT 1 FROM users u WHERE u.role = 'admin' AND u.status = 'active'
         AND EXISTS (SELECT 1 FROM accounts a WHERE a.user_id = u.id AND a.password IS NOT NULL) LIMIT 1`,
    );
    if (!rows.length) throw new AdminError("last-admin");
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export async function setBlocked(actor: Actor, userId: string, blocked: boolean) {
  const user = await userById(userId);
  await keepingAnAdmin(async (client) => {
    await client.query("UPDATE users SET status = $2, updated_at = now() WHERE id = $1", [userId, blocked ? "blocked" : "active"]);
  });
  // Signed out everywhere. A blocked user is refused anyway (lib/admin/session.ts).
  if (blocked) await (await auth().$context).internalAdapter.deleteUserSessions(userId);
  await record(blocked ? "user_blocked" : "user_unblocked", { actor, target: user });
}

export async function setRole(actor: Actor, userId: string, role: unknown) {
  if (!isRole(role)) throw new AdminError("invalid");
  const user = await userById(userId);
  await keepingAnAdmin((client) => client.query("UPDATE users SET role = $2, updated_at = now() WHERE id = $1", [userId, role]));
  const names = { admin: "מנהל", supplier: "ספק" };
  await record("role_changed", { actor, target: user, changes: [`תפקיד: ${names[user.role]} ← ${names[role]}`] });
}

export async function removeUser(actor: Actor, userId: string) {
  const user = await userById(userId);
  // Sessions and the password go with the user.
  await keepingAnAdmin((client) => client.query("DELETE FROM users WHERE id = $1", [userId]));
  await record("user_removed", { actor, target: user });
}
