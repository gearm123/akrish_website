/**
 * The one place the site's content comes from. Visitors never cause a database query: pages read
 * the published copy (Netlify Blobs; a file elsewhere), else the copy taken at build time, else
 * the data files. The database is read only to make those copies (lib/content/db.ts).
 */
import "server-only";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { getDeployStore, getStore } from "@netlify/blobs";
import { cache } from "react";
import { backupContent } from "./backup";
import { SHAPE, type Content, type Snapshot } from "./types";

const folder = () => join(process.cwd(), ".content");
const usable = (snapshot: unknown) => ((snapshot as Snapshot | null)?.shape === SHAPE && (snapshot as Snapshot).content ? (snapshot as Snapshot) : undefined);

function readFile(name: string): Snapshot | undefined {
  try {
    return usable(JSON.parse(readFileSync(join(folder(), name), "utf8")));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") console.error(error);
  }
}

/** A production deploy shares one copy between deploys; a preview keeps its own. */
function blobs() {
  // The signal keeps Next from holding a second copy of each response: with one, the client's
  // cancel of a "not found" body never returns, so an empty store would hang every read.
  const request: typeof fetch = (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(10_000) });
  const options = { name: "site-content", consistency: "strong", fetch: request } as const;
  const context = process.env.CONTENT_CONTEXT;
  try {
    return context && context !== "production" ? getDeployStore(options) : getStore(options);
  } catch {
    // Not on Netlify.
    return undefined;
  }
}

let last: { tag: string; snapshot: Snapshot | undefined } | undefined;

export async function readPublished(): Promise<Snapshot | undefined> {
  const store = blobs();
  if (!store) {
    let tag: string;
    try {
      const { mtimeMs, size } = statSync(join(folder(), "published.json"));
      tag = `${mtimeMs}-${size}`;
    } catch {
      return undefined;
    }
    if (last?.tag !== tag) last = { tag, snapshot: readFile("published.json") };
    return last.snapshot;
  }
  // Only downloaded again when it has changed.
  const found = await store.getWithMetadata("content", { type: "json", etag: last?.tag });
  if (!found) return undefined;
  if (found.data === null && last && found.etag === last.tag) return last.snapshot;
  last = { tag: found.etag ?? "", snapshot: usable(found.data) };
  return last.snapshot;
}

export async function writePublished(snapshot: Snapshot) {
  const store = blobs();
  const write = async () => {
    if (store) return void (await store.setJSON("content", snapshot));
    mkdirSync(folder(), { recursive: true });
    writeFileSync(join(folder(), "published.json"), JSON.stringify(snapshot));
  };
  try {
    await write();
  } catch (error) {
    console.error(error);
    await write();
  }
}

let built: { snapshot: Snapshot | undefined } | undefined;
/** The copy scripts/content-snapshot.mjs took before the build. */
export const buildSnapshot = () => (built ??= { snapshot: readFile("build.json") }).snapshot;

let current: Content | undefined;

/** The content last loaded. Call loadContent first. */
export const content = (): Content => current ?? backupContent;

/** Brings `content()` up to date: at the start of every page, metadata function and API route. */
export const loadContent = cache(async (): Promise<Content> => {
  const build = buildSnapshot();
  // A build reads its one copy, the same for every page.
  if (process.env.NEXT_PHASE === "phase-production-build") return (current = build?.content ?? backupContent);
  try {
    const published = await readPublished();
    const newest = published && published.savedAt >= (build?.savedAt ?? 0) ? published : build;
    return (current = newest?.content ?? backupContent);
  } catch (error) {
    // Keep showing what was last read.
    console.error(error);
    return (current ??= build?.content ?? backupContent);
  }
});
