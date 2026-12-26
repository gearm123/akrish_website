import { PanelShell } from "@/components/panel/PanelShell";
import { requireRole } from "@/lib/admin/session";

/** Each page checks the role again: moving between pages does not run this a second time. */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireRole("admin");
  return <PanelShell name={admin.name}>{children}</PanelShell>;
}
