/** Makes what is in the database what the site shows: a new published copy, and the changed pages refreshed. */
import "server-only";
import { revalidatePath } from "next/cache";
import { langs } from "../i18n";
import { affectedPaths } from "./affected";
import { readDatabase } from "./db";
import { buildSnapshot, loadContent, readPublished, writePublished } from "./store";
import { SHAPE } from "./types";

export type Published = { ok: true; refreshed: string[] | "all" } | { ok: false; status: string; reason: string };

export async function publish({ all = false } = {}): Promise<Published> {
  const found = await readDatabase();
  // Visitors keep the last good copy.
  if (found.status !== "ok") return { ok: false, status: found.status, reason: found.reason };
  // The copy as it is now, not one this request read earlier.
  const before = (await readPublished())?.content ?? (await loadContent());
  // After a build that could not read the database, its pages may hold anything.
  const paths = all || buildSnapshot()?.source !== "database" ? "all" : affectedPaths(before, found.content);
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
  return { ok: true, refreshed: paths };
}
