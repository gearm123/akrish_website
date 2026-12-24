// Copies the customer's CRM export into data/products.json:  npm run import-products
// Only the fields listed here are published, so original names, descriptions and hold reasons
// (which can name customers) stay in media-source/. Products on hold are left out altogether.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve } from "node:path";

export const source = fileURLToPath(new URL("../media-source/catalog/akrish-products.json", import.meta.url));
const target = fileURLToPath(new URL("../data/products.json", import.meta.url));
const published = ["id", "category", "type", "models", "nameHe", "nameEn", "priceIls", "status", "addsTo", "yearFrom", "yearTo"];

export async function importProducts() {
  const { products } = JSON.parse(await readFile(source, "utf8"));
  const count = (status) => products.filter((p) => p.status === status).length;
  const counts = { read: products.length, priced: count("active"), quote: count("quote"), hidden: count("hold") };
  if (counts.priced + counts.quote + counts.hidden !== counts.read) throw new Error("A product has a status other than active, quote or hold.");
  for (const p of products) {
    if ((p.status === "active") !== (typeof p.priceIls === "number") && p.status !== "hold") throw new Error(`Product ${p.id}: the status and the price disagree.`);
  }
  const cleaned = products
    .filter((p) => p.status !== "hold")
    .map((p) => Object.fromEntries(published.filter((key) => p[key] !== undefined).map((key) => [key, p[key]])));
  return { counts, products: cleaned };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { counts, products } = await importProducts();
  // One product per line, so a price change reads as one changed line.
  await writeFile(target, `[\n${products.map((p) => `  ${JSON.stringify(p)}`).join(",\n")}\n]\n`);
  console.log(`${counts.read} products read: ${counts.priced} priced, ${counts.quote} quote, ${counts.hidden} hidden.`);
}
