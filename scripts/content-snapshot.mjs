/**
 * Runs before `next build`: reads the content once, for every page of the build.
 * From the database; if that cannot be reached, the copy the live site last published; else (and
 * while the tables are missing or empty) nothing, and the build uses the files under /data.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import "./ts-hooks.mjs";

const { readDatabase } = await import("../lib/content/db.ts");
const { SHAPE } = await import("../lib/content/types.ts");

/** From the site as it is now deployed. */
async function published() {
  const { URL: site, PUBLISH_SECRET: secret } = process.env;
  if (!site || !secret) return;
  try {
    const response = await fetch(new URL("/api/publish", site), { headers: { authorization: `Bearer ${secret}` }, signal: AbortSignal.timeout(20_000) });
    const snapshot = response.ok ? await response.json() : null;
    return snapshot?.shape === SHAPE ? { ...snapshot, source: "published" } : undefined;
  } catch (error) {
    console.warn(`Content: no published copy from ${site}: ${error.message}`);
  }
}

mkdirSync(".content", { recursive: true });
rmSync(".content/build.json", { force: true });
const started = Date.now();
const found = await readDatabase();
const snapshot = found.status === "ok" ? { shape: SHAPE, savedAt: started, source: "database", content: found.content } : found.status === "down" ? await published() : undefined;
if (snapshot) writeFileSync(".content/build.json", JSON.stringify(snapshot));
const from = { database: "the database", published: "the live site's published copy" }[snapshot?.source] ?? "the files under /data";
console.log(`Content for this build: from ${from}${found.status === "ok" ? "" : ` (database ${found.status}: ${found.reason})`}.`);
// Ends by itself; a connection that never answered is not waited for.
setTimeout(() => process.exit(0), 3000).unref();
