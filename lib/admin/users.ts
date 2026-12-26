/** What an admin does to users. The callers check that it is an admin (lib/admin/session.ts). */
import "server-only";
import type { PoolClient } from "pg";
import * as z from "zod";
import { record } from "./activity";
import { getAuth, issuedTokens } from "./auth";
import { adminPool } from "./db";
import { isRole, type Role } from "./roles";

export type Actor = { id: string; name: string };
export type UserRow = { id: string; name: string; email: string; role: Role; status: "active" | "blocked"; lastLoginAt: Date | null; hasPassword: boolean; linkUntil: Date | null };

export type Problem = "invalid" | "taken" | "missing" | "blocked" | "last-admin";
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
    `SELECT u.id, u.name, u.email, u.role, u.status, u.last_login_at AS "lastLoginAt",
       EXISTS (SELECT 1 FROM accounts a WHERE a.user_id = u.id AND a.password IS NOT NULL) AS "hasPassword",
       (SELECT max(l.expires_at) FROM one_time_links l WHERE l.value = u.id AND l.expires_at > now()) AS "linkUntil"
     FROM users u ORDER BY u.created_at, u.id`,
  );
  return rows;
}

async function userById(id: string) {
  const { rows } = await adminPool().query("SELECT id, name, email, role, status FROM users WHERE id = $1", [id]);
  if (!rows[0]) throw new AdminError("missing");
  return rows[0] as Pick<UserRow, "id" | "name" | "email" | "role" | "status">;
}

const newUser = z.object({ name: z.string().trim().min(2).max(80), email: z.email().max(200).transform((e) => e.toLowerCase()), role: z.enum(["admin", "supplier"]) });

export async function createUser(actor: Actor, input: unknown) {
  const parsed = newUser.safeParse(input);
  if (!parsed.success) throw new AdminError("invalid");
  const { internalAdapter } = await auth().$context;
  if (await internalAdapter.findUserByEmail(parsed.data.email)) throw new AdminError("taken");
  const user = await internalAdapter.createUser({ ...parsed.data, emailVerified: true, status: "active" }, { method: "admin" });
  await record("user_created", { actor, target: user });
  return user.id;
}

/** A fresh one-time link for choosing a password; the user's earlier ones stop working. */
export async function createLink(actor: Actor, userId: string) {
  const user = await userById(userId);
  if (user.status !== "active") throw new AdminError("blocked");
  await adminPool().query("DELETE FROM one_time_links WHERE value = $1", [userId]);
  await auth().api.requestPasswordReset({ body: { email: user.email } });
  const token = issuedTokens.get(userId);
  issuedTokens.delete(userId);
  if (!token) throw new Error("No link was made");
  await record("link_created", { actor, target: user });
  return { name: user.name, path: `/set-password?token=${encodeURIComponent(token)}` };
}

/** Whether the link can still be used; using it is Better Auth's. */
export async function linkOwner(token: string) {
  const { internalAdapter } = await auth().$context;
  const found = await internalAdapter.findVerificationValue(`reset-password:${token}`);
  if (!found || found.expiresAt < new Date()) return undefined;
  const user = await userById(found.value).catch(() => undefined);
  return user?.status === "active" ? user : undefined;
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
    if (blocked) await client.query("DELETE FROM one_time_links WHERE value = $1", [userId]);
  });
  // Signed out everywhere. A blocked user is refused anyway (lib/admin/session.ts).
  if (blocked) await (await auth().$context).internalAdapter.deleteUserSessions(userId);
  await record(blocked ? "user_blocked" : "user_unblocked", { actor, target: user });
}

export async function setRole(actor: Actor, userId: string, role: unknown) {
  if (!isRole(role)) throw new AdminError("invalid");
  const user = await userById(userId);
  await keepingAnAdmin((client) => client.query("UPDATE users SET role = $2, updated_at = now() WHERE id = $1", [userId, role]));
  await record("role_changed", { actor, target: user });
}

export async function removeUser(actor: Actor, userId: string) {
  const user = await userById(userId);
  await keepingAnAdmin(async (client) => {
    await client.query("DELETE FROM one_time_links WHERE value = $1", [userId]);
    // Sessions and the password go with the user.
    await client.query("DELETE FROM users WHERE id = $1", [userId]);
  });
  await record("user_removed", { actor, target: user });
}
