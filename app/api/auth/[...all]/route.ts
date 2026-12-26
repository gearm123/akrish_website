/** The only parts of Better Auth that can be called from outside. Everything else is not found. */
import { getAuth } from "@/lib/admin/auth";
import { editorCookie } from "@/lib/admin/editor-cookie";
import { createReadyUsers } from "@/lib/admin/ready-users";

const open = new Set(["sign-in/username", "sign-out"]);

export async function POST(request: Request, { params }: { params: Promise<{ all: string[] }> }) {
  const path = (await params).all.join("/");
  if (!open.has(path)) return Response.json({ code: "NOT_FOUND" }, { status: 404 });
  const auth = getAuth();
  if (!auth) return Response.json({ code: "NOT_CONFIGURED" }, { status: 503 });
  if (path === "sign-in/username") await createReadyUsers((await auth.$context).password.hash);
  const response = await auth.handler(request);
  if (!response.ok) return response;
  const admin = path === "sign-in/username" && (await response.clone().json()).user?.role === "admin";
  response.headers.append("Set-Cookie", editorCookie(admin, new URL(request.url).protocol === "https:"));
  return response;
}
