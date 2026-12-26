/** Lets a script import the site's own TypeScript: "@/…", names without an extension, and JSON. */
import { existsSync, readFileSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = new URL("..", import.meta.url);
const isFile = (path) => existsSync(path) && statSync(path).isFile();

registerHooks({
  resolve(specifier, context, next) {
    const local = specifier.startsWith("@/") ? new URL(specifier.slice(2), root) : specifier.startsWith(".") && context.parentURL ? new URL(specifier, context.parentURL) : undefined;
    if (local && !local.pathname.includes("/node_modules/")) {
      const path = fileURLToPath(local);
      const found = [path, `${path}.ts`, `${path}.tsx`, `${path}/index.ts`].find(isFile);
      if (found) return next(pathToFileURL(found).href, context);
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.endsWith(".json") && !url.includes("/node_modules/")) {
      return { format: "module", source: `export default ${readFileSync(new URL(url), "utf8")}`, shortCircuit: true };
    }
    return next(url, context);
  },
});
