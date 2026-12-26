/** Counts for the home page of the admin. */
import "server-only";
import { adminPool } from "./db";

export type ProductFigures = { visible: number; hidden: number; noPicture: number; noPrice: number };

/** A picture of its own: a design or an installed photo, not the drawn placeholder of a sample. */
export async function productFigures(): Promise<ProductFigures> {
  const own = (column: string) => `(${column} <> '' AND ${column} NOT LIKE '/images/kit-%')`;
  const { rows } = await adminPool().query(
    `SELECT count(*) FILTER (WHERE visible)::int AS visible,
       count(*) FILTER (WHERE NOT visible)::int AS hidden,
       count(*) FILTER (WHERE NOT ${own("flat_image")} AND installed_photos::text = '[]'
         AND NOT EXISTS (SELECT 1 FROM designs d WHERE d.product_id = p.id AND d.visible AND ${own("d.image")}))::int AS "noPicture",
       count(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM prices x WHERE x.product_id = p.id AND x.visible))::int AS "noPrice"
     FROM products p`,
  );
  return rows[0];
}
