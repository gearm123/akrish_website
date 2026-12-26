/** Pictures uploaded in the admin: Netlify Blobs, or a folder elsewhere. Named by their content, so never replaced. */
import "server-only";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { getStore } from "@netlify/blobs";

const folder = () => join(process.cwd(), ".content", "media");
export const mediaName = /^[0-9a-f]{20}\.webp$/;

function blobs() {
  try {
    return getStore({ name: "site-media", consistency: "strong" });
  } catch {
    // Not on Netlify.
    return undefined;
  }
}

/** The address it is shown at. */
export async function saveMedia(file: Buffer): Promise<string> {
  const name = `${createHash("sha256").update(file).digest("hex").slice(0, 20)}.webp`;
  const store = blobs();
  if (store) await store.set(name, new Blob([new Uint8Array(file)]));
  else {
    mkdirSync(folder(), { recursive: true });
    writeFileSync(join(folder(), name), file);
  }
  return `/media/${name}`;
}

export async function readMedia(name: string): Promise<Uint8Array | undefined> {
  if (!mediaName.test(name)) return undefined;
  const store = blobs();
  if (store) {
    const found = await store.get(name, { type: "arrayBuffer" });
    return found ? new Uint8Array(found) : undefined;
  }
  try {
    return new Uint8Array(readFileSync(join(folder(), name)));
  } catch {
    return undefined;
  }
}
