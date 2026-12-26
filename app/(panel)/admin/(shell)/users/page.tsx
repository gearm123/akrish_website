import type { Metadata } from "next";
import { UsersView } from "@/components/panel/UsersView";
import { roleNames } from "@/lib/admin/roles";
import { requireRole } from "@/lib/admin/session";
import { listUsers } from "@/lib/admin/users";
import { when } from "@/components/panel/when";

export const metadata: Metadata = { title: "משתמשים" };

export default async function UsersPage() {
  const admin = await requireRole("admin");
  const users = (await listUsers()).map(({ lastLoginAt, linkUntil, ...u }) => ({
    ...u,
    roleName: roleNames[u.role],
    you: u.id === admin.id,
    lastLogin: lastLoginAt ? when(lastLoginAt) : "",
    linkUntil: linkUntil ? when(linkUntil) : "",
  }));
  return <UsersView users={users} />;
}
