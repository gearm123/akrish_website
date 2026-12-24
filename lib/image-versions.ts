/** Read by next.config.ts only: a short content hash for every picture under public/images. */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

/** { "/images/a.webp": "1a2b3c4d" } */
export function imageVersions(publicDir = join(process.cwd(), "public")) {
  const files = readdirSync(join(publicDir, "images"), { recursive: true, withFileTypes: true }).filter((f) => f.isFile());
  return Object.fromEntries(
    files.map((f) => {
      const path = join(f.parentPath, f.name);
      return [`/${relative(publicDir, path).split(sep).join("/")}`, createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 8)];
    }),
  );
}
