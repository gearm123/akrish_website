/** The only parts of Better Auth that can be called from outside. Everything else is not found. */
import { getAuth } from "@/lib/admin/auth";
import { createReadyUsers } from "@/lib/admin/ready-users";

const open = new Set(["sign-in/username", "sign-out"]);

export async function POST(request: Request, { params }: { params: Promise<{ all: string[] }> }) {
  const path = (await params).all.join("/");
  if (!open.has(path)) return Response.json({ code: "NOT_FOUND" }, { status: 404 });
  const auth = getAuth();
  if (!auth) return Response.json({ code: "NOT_CONFIGURED" }, { status: 503 });
  if (path === "sign-in/username") await createReadyUsers((await auth.$context).password.hash);
  return auth.handler(request);
}
