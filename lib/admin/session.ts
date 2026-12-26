/** Who is asking. Every private page and every action starts here; a menu hides nothing. */
import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuth } from "./auth";
import { homeOf, isRole, type Role } from "./roles";

export type Viewer = { id: string; name: string; role: Role; session: string };

/** Read from the database each time, so a block or a new role counts at once. */
export const viewer = cache(async (): Promise<Viewer | undefined> => {
  // Asked for first: it keeps the page from being built ahead of time.
  const requested = await headers();
  const found = await getAuth()?.api.getSession({ headers: requested });
  if (!found) return undefined;
  const { id, name, role, status } = found.user;
  return status === "active" && isRole(role) ? { id, name, role, session: found.session.id } : undefined;
});

/** The viewer, if of this role; otherwise sent to log in, or to their own page. */
export async function requireRole(role: Role): Promise<Viewer> {
  const who = await viewer();
  if (!who) redirect("/login");
  if (who.role !== role) redirect(homeOf(who.role));
  return who;
}
