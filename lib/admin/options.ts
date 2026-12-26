/** The lists the editing screens choose from, hidden ones included. */
import "server-only";
import { getKits } from "../catalog";
import { twoToneColors } from "../content/tables";
import { loadContent } from "../content/store";
import { kitPicture } from "../pictures";
import { kitPhoto } from "../stock";
import { adminPool } from "./db";

type Options = [string, string][];

export async function options() {
  const rows = async (table: string) => (await adminPool().query(`SELECT * FROM ${table} ORDER BY sort_order`)).rows;
  const [categories, brands, models, colours, choices, groups, counts] = await Promise.all([
    rows("categories"), rows("brands"), rows("models"), rows("colours"), rows("options"), rows("menu_groups"),
    adminPool().query("SELECT category_id, count(*)::int AS n FROM products GROUP BY category_id"),
  ]);
  await loadContent();
  // What the product cards show now: a temporary photo, the product's own, or the stand-in.
  const shown = new Map(await Promise.all((await getKits()).map(async (kit) => [kit.id, (await kitPhoto(kit))?.src ?? kitPicture(kit)] as const)));
  const named = (list: { id: string; name_he: string }[]): Options => list.map((r) => [r.id, r.name_he]);
  const brandName = new Map(brands.map((b) => [b.id, b.name_he]));
  const all = colours.map((c) => ({ id: c.id, name: { he: c.name_he, en: c.name_en ?? c.name_he }, hex: c.hex, bodyOnly: c.body_only }));
  const colourOptions: Options = [...all.filter((c) => !c.bodyOnly), ...twoToneColors(all)].map((c) => [c.id, c.name.he]);
  return {
    categories: named(categories),
    brands: named(brands),
    models: models.filter((m) => !m.whole_brand).map((m) => ({ id: m.id as string, name: `${brandName.get(m.brand_id) ?? ""} ${m.name_he}`, categoryId: m.category_id as string })),
    colours: colourOptions,
    styles: named(choices.filter((c) => c.kind === "styles")),
    materials: named(choices.filter((c) => c.kind === "materials")),
    finishes: named(choices.filter((c) => c.kind === "finishes")),
    groups: named(groups),
    counts: Object.fromEntries(counts.rows.map((r) => [r.category_id, r.n])) as Record<string, number>,
    /** The picture the site shows for a product without one of its own. */
    shownPicture: (id: string) => shown.get(id),
  };
}
