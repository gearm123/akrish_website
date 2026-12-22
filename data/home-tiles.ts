import type { Localized } from "@/lib/types";

/**
 * The four vehicle type tiles on the home page. `link` is the category the tile
 * opens (and whose photo it shows); `categories` are the ones its kit count adds up.
 * The other categories are listed in a line under the tiles.
 */
export const homeTiles: { link: string; name: Localized; models: Localized; categories: string[] }[] = [
  {
    link: "off-road",
    name: { he: "שטח", en: "Off-road" },
    models: { he: "Maverick, RZR, Wildcat, KRX", en: "Maverick, RZR, Wildcat, KRX" },
    categories: ["off-road"],
  },
  {
    link: "atv",
    name: { he: "טרקטורונים", en: "ATVs" },
    models: { he: "YFZ, Raptor, Scrambler, Outlaw", en: "YFZ, Raptor, Scrambler, Outlaw" },
    categories: ["atv"],
  },
  {
    link: "jet-skis",
    name: { he: "ים", en: "Sea" },
    models: { he: "Spark, RXP, VX, FX", en: "Spark, RXP, VX, FX" },
    categories: ["jet-skis", "boat-mats"],
  },
  {
    link: "motorcycles",
    name: { he: "דו-גלגלי", en: "Two-wheelers" },
    models: { he: "MT-07, ZX-10, Tracer, TMAX", en: "MT-07, ZX-10, Tracer, TMAX" },
    categories: ["motorcycles", "scooters", "e-scooters"],
  },
];
