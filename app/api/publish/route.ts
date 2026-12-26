/**
 * Makes what is in the database what the site shows: saves a new published copy and refreshes the
 * pages it changes. Call it after editing the database. See docs/DATABASE.md.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { affectedPaths } from "@/lib/content/affected";
import { readDatabase } from "@/lib/content/db";
import { buildSnapshot, loadContent, readPublished, writePublished } from "@/lib/content/store";
import { SHAPE } from "@/lib/content/types";
import { langs } from "@/lib/i18n";

const digest = (text: string) => createHash("sha256").update(text).digest();
const reply = (status: number, body: unknown) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Without PUBLISH_SECRET the route does not exist. */
function refused(request: Request) {
  const secret = process.env.PUBLISH_SECRET;
  if (!secret) return reply(404, { error: "not-found" });
  if (!timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`))) return reply(401, { error: "unauthorized" });
}

/** The published copy, for a build that cannot reach the database. */
export async function GET(request: Request) {
  return refused(request) ?? reply(200, (await readPublished()) ?? null);
}

export async function POST(request: Request) {
  const no = refused(request);
  if (no) return no;
  const found = await readDatabase();
  // Visitors keep the last good copy.
  if (found.status !== "ok") {
    console.error(`Not published: ${found.reason}`);
    return reply(503, { error: `database-${found.status}` });
  }
  const before = await loadContent();
  // After a build that could not read the database, its pages may hold anything.
  const stale = buildSnapshot()?.source !== "database" || new URL(request.url).searchParams.has("all");
  const paths = stale ? "all" : affectedPaths(before, found.content);
  await writePublished({ shape: SHAPE, savedAt: Date.now(), source: "database", content: found.content });
  if (paths === "all") {
    revalidatePath("/", "layout");
    revalidatePath("/sitemap.xml");
  } else {
    for (const path of paths) {
      if (path === "/sitemap.xml") revalidatePath(path);
      // Hebrew has no prefix in the address, but the pages are under /he.
      else for (const lang of langs) revalidatePath(`/${lang}${path === "/" ? "" : path}`);
    }
  }
  return reply(200, { published: true, refreshed: paths });
}
