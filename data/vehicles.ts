import type { Brand, Model } from "@/lib/types";

const brand = (id: string, he: string, en: string): Brand => ({
  id,
  slug: id,
  name: { he, en },
  description: { he: `ערכות גרפיקה לכלים של ${he}.`, en: `Graphic kits for ${en} vehicles.` },
});

export const brands: Brand[] = [
  brand("yamaha", "ימאהה", "Yamaha"),
  brand("can-am", "קאן-אם", "Can-Am"),
  brand("polaris", "פולריס", "Polaris"),
  brand("arctic-cat", "ארקטיק קט", "Arctic Cat"),
  brand("cfmoto", "CFMOTO", "CFMOTO"),
  brand("kawasaki", "קוואסאקי", "Kawasaki"),
  brand("suzuki", "סוזוקי", "Suzuki"),
  brand("tom-ride", "טום רייד", "Tom Ride"),
  brand("ktm", "KTM", "KTM"),
  brand("husqvarna", "הוסקוורנה", "Husqvarna"),
  brand("gasgas", "GasGas", "GasGas"),
  brand("surron", "Surron", "Surron"),
  brand("talaria", "Talaria", "Talaria"),
  brand("honda", "הונדה", "Honda"),
  brand("vespa", "וספה", "Vespa"),
  brand("sea-doo", "סי-דו", "Sea-Doo"),
];

/** Model names per category and brand, as [slug, name]. Years are added only when known. */
const lineup: [categoryId: string, brandId: string, models: [slug: string, name: string][]][] = [
  ["off-road", "can-am", [["maverick-x3", "Maverick X3"], ["maverick-r", "Maverick R"], ["maverick-1000", "Maverick 1000"], ["traxter", "Traxter"]]],
  ["off-road", "polaris", [["rzr-pro", "RZR PRO"], ["rzr-1000-xp-turbo", "RZR 1000 XP Turbo"], ["rzr-900-xp", "RZR 900 XP"], ["rzr-800-s", "RZR 800 S"], ["general", "General"]]],
  ["off-road", "arctic-cat", [["wildcat-x", "Wildcat X"], ["wildcat-xx", "Wildcat XX"]]],
  ["off-road", "cfmoto", [["zforce-1000", "ZForce 1000"]]],
  ["off-road", "yamaha", [["yxz", "YXZ"]]],
  ["off-road", "kawasaki", [["krx-1000", "KRX 1000"]]],
  ["atv", "yamaha", [["yfz-450r", "YFZ 450R"], ["yfz-450b", "YFZ 450B"], ["raptor-700", "Raptor 700"], ["raptor-350", "Raptor 350"]]],
  ["atv", "polaris", [["scrambler", "Scrambler"], ["sportsman-850", "Sportsman 850"], ["outlaw", "Outlaw"]]],
  ["atv", "suzuki", [["ltr", "LTR"]]],
  ["atv", "tom-ride", [["tr300", "TR300"], ["tr400", "TR400"], ["tr500", "TR500"]]],
  ["motorcycles", "kawasaki", [["zx-10", "ZX-10"], ["z900", "Z900"], ["z650", "Z650"], ["z500", "Z500"], ["kx", "KX"]]],
  ["motorcycles", "yamaha", [["mt-07", "MT-07"], ["mt-10", "MT-10"], ["r6", "R6"], ["r7", "R7"], ["tracer", "Tracer"], ["tenere-700", "Tenere 700"], ["yz", "YZ"], ["wr", "WR"]]],
  ["motorcycles", "ktm", [["rc-200-390", "RC 200-390"], ["1290", "1290"]]],
  ["motorcycles", "suzuki", [["gsx-r-1000", "GSX-R 1000"], ["rmz", "RMZ"]]],
  ["scooters", "yamaha", [["xmax", "XMAX"], ["tmax", "TMAX"]]],
  ["scooters", "honda", [["x-adv", "X-ADV"]]],
  ["scooters", "vespa", [["sprint", "Sprint"]]],
  ["jet-skis", "sea-doo", [["spark", "Spark"], ["rxp", "RXP"], ["gtx-rxt", "GTX/RXT"], ["gtr-230", "GTR 230"], ["gti-gtr", "GTI/GTR"]]],
  ["jet-skis", "yamaha", [["vx", "VX"], ["gp", "GP"], ["fx", "FX"], ["ex-deluxe", "EX Deluxe"], ["superjet", "SuperJet"]]],
  ["jet-skis", "kawasaki", [["ultra", "Ultra"]]],
];

/** Brands listed without model names. */
const brandOnly: [categoryId: string, brandId: string][] = [
  ["motorcycles", "husqvarna"],
  ["motorcycles", "gasgas"],
  ["motorcycles", "surron"],
  ["motorcycles", "talaria"],
];

const model = (slug: string, brandId: string, categoryId: string, name: string): Model => ({
  id: slug,
  slug,
  brandId,
  categoryId,
  name: { he: name, en: name },
  description: { he: `ערכות גרפיקה בהתאמה ל-${name}.`, en: `Graphic kits designed for the ${name}.` },
});

export const models: Model[] = [
  ...lineup.flatMap(([categoryId, brandId, list]) => list.map(([slug, name]) => model(slug, brandId, categoryId, name))),
  ...brandOnly.map(([categoryId, brandId]) => ({
    ...model(brandId, brandId, categoryId, brands.find((b) => b.id === brandId)!.name.en!),
    wholeBrand: true,
  })),
];
