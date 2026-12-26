/**
 * Makes what is in the database what the site shows: saves a new published copy and refreshes the
 * pages it changes. Call it after editing the database. See docs/DATABASE.md.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { publish } from "@/lib/content/publish";
import { readPublished } from "@/lib/content/store";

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
  const done = await publish({ all: new URL(request.url).searchParams.has("all") });
  if (!done.ok) {
    console.error(`Not published: ${done.reason}`);
    return reply(503, { error: `database-${done.status}` });
  }
  return reply(200, { published: true, refreshed: done.refreshed });
}
