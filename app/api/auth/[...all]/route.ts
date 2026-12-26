/** The only parts of Better Auth that can be called from outside. Everything else is not found. */
import { getAuth } from "@/lib/admin/auth";

const open = new Set(["sign-in/email", "sign-out", "reset-password", "setup-admin"]);

export async function POST(request: Request, { params }: { params: Promise<{ all: string[] }> }) {
  if (!open.has((await params).all.join("/"))) return Response.json({ code: "NOT_FOUND" }, { status: 404 });
  const auth = getAuth();
  if (!auth) return Response.json({ code: "NOT_CONFIGURED" }, { status: 503 });
  return auth.handler(request);
}
