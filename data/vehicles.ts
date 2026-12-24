import type { Brand, Model } from "@/lib/types";
import { hebrewSpellings } from "./search-spellings";

const brand = (id: string, he: string, en: string): Brand => ({
  id,
  slug: id,
  name: { he, en },
  description: { he: `מדבקות לכלים של ${he}.`, en: `Decals for ${en} vehicles.` },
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
  { ...brand("sea-doo", "Sea-Doo", "Sea-Doo"), alias: hebrewSpellings["Sea-Doo"][0] },
  brand("tgb", "TGB", "TGB"),
  brand("access", "Access", "Access"),
  brand("kymco", "קימקו", "Kymco"),
  brand("segway", "Segway", "Segway"),
  brand("kidow", "Kidow", "Kidow"),
  brand("tiger", "Tiger", "Tiger"),
  brand("bmw", "BMW", "BMW"),
  brand("husaberg", "Husaberg", "Husaberg"),
  brand("sherco", "Sherco", "Sherco"),
  brand("beta", "Beta", "Beta"),
  brand("tm", "TM", "TM"),
  brand("ycf", "YCF", "YCF"),
];

/** A name, or [Hebrew, English] where they differ. */
type Name = string | [he: string, en: string];
/** Model years as ranges, only where the business gave them. An open end means still sold. */
type Years = [from: number, to?: number][];

const seats = (name: string): Name => [`${name} 4 מושבים`, `${name} 4-seat`];

/** Model names per category and brand, as [slug, name, years]. Slugs are page addresses: never change one. */
const lineup: [categoryId: string, brandId: string, models: [slug: string, name: Name, years?: Years][]][] = [
  ["off-road", "can-am", [
    ["maverick-x3", "Maverick X3"], ["maverick-x3-4-seat", seats("Maverick X3")], ["maverick-r", "Maverick R"],
    ["maverick-1000", "Maverick 1000"], ["maverick-1000-4-seat", seats("Maverick 1000")], ["maverick-1000-sport", "Maverick 1000 Sport"], ["traxter", "Traxter"],
    ["maverick-1000-sport-4-seat", seats("Maverick 1000 Sport")], ["traxter-max", "Traxter MAX"],
  ]],
  ["off-road", "polaris", [
    ["rzr-pro", "RZR PRO"], ["rzr-1000-xp-turbo", "RZR 1000 XP Turbo"], ["rzr-1000-4-seat", seats("RZR 1000")],
    ["rzr-900-xp", "RZR 900 XP"], ["rzr-900-xp-4-seat", seats("RZR 900 XP")], ["rzr-900-s", "RZR 900 S"], ["rzr-800-s", "RZR 800 S"],
    ["rzr-570", "RZR 570"], ["rzr-200", "RZR 200"], ["rzr-170", "RZR 170"], ["general", "General"], ["ranger", "Ranger"],
    ["rzr-pro-r", "RZR PRO R"], ["rzr-1000-s", "RZR 1000 S"], ["rzr-1000-xp", "RZR 1000 XP"], ["rzr-turbo-s", "RZR Turbo S"],
    ["rzr-900-s-4-seat", seats("RZR 900 S")], ["rzr-turbo-s-4-seat", seats("RZR Turbo S")],
  ]],
  ["off-road", "arctic-cat", [["wildcat-x", "Wildcat X"], ["wildcat-xx", "Wildcat XX"], ["wildcat-1000", "Wildcat 1000"]]],
  ["off-road", "cfmoto", [["zforce-1000", "ZForce 1000"], ["uforce-u10-pro", "UForce U10 PRO"]]],
  ["off-road", "segway", [["villain", "Villain"]]],
  ["off-road", "yamaha", [["yxz", "YXZ"]]],
  ["off-road", "kawasaki", [["krx-1000", "KRX 1000"]]],
  ["atv", "yamaha", [["yfz-450r", "YFZ 450R"], ["yfz-450b", "YFZ 450B"], ["raptor-700", "Raptor 700"], ["raptor-350", "Raptor 350"]]],
  ["atv", "can-am", [["renegade-1000", "Renegade 1000"], ["outlander-1000", "Outlander 1000"],
    ["renegade-500", "Renegade 500"], ["renegade-800", "Renegade 800"], ["outlander-600", "Outlander 600"], ["outlander-800", "Outlander 800"], ["ds-450", "DS 450"],
  ]],
  ["atv", "polaris", [["scrambler", "Scrambler 850/1000"], ["sportsman-850", "Sportsman 850"], ["outlaw", "Outlaw 450-525"]]],
  ["atv", "suzuki", [["ltr", "LTR"]]],
  ["atv", "arctic-cat", [["dvx-400", "DVX 400"], ["alterra-700", "Alterra 700"]]],
  ["atv", "tgb", [["tgb-500-600", "500-600"]]],
  ["atv", "access", [["access-300-400", "300-400"], ["access-650", "650"], ["access-430", "430"], ["access-800", "800"]]],
  ["atv", "cfmoto", [["cfmoto-520", "520"]]],
  ["atv", "kymco", [["maxxer-250-300", "Maxxer 250-300"]]],
  ["electric-atvs", "tom-ride", [["tr240", "TR-240"], ["tr300", "TR-300"], ["tr400", "TR-400"], ["tr500", "TR-500"]]],
  ["electric-atvs", "kidow", [["kidow-tiger", "Tiger"]]],
  ["electric-atvs", "tiger", [["tiger-2", "Tiger 2"], ["tiger-12", "Tiger 12"], ["tiger-13", "Tiger 13"], ["tiger-15", "Tiger 15"]]],
  ["motorcycles", "kawasaki", [["zx-10", "ZX-10"], ["z900", "Z900"], ["z650", "Z650"], ["z500", "Z500"], ["kx", "KX"], ["z125", "Z125"], ["z800", "Z800"]]],
  ["motorcycles", "yamaha", [["r3", "R3"], ["r6", "R6"], ["r7", "R7"], ["mt-07", "MT-07"], ["mt-10", "MT-10"], ["tracer", "Tracer"], ["tenere-700", "Tenere 700"], ["yz", "YZ"], ["wr", "WR"], ["ttr110", "TTR110"], ["r1", "R1"], ["mt-09", "MT-09"]]],
  ["motorcycles", "ktm", [["rc-200-390", "RC 200-390"], ["1290", "1290"], ["525", "525"]]],
  ["motorcycles", "honda", [["cb650r", "CB650R"], ["crf", "CRF"], ["cbr-125", "CBR 125"], ["cbr-250", "CBR 250"], ["cbr-600", "CBR 600"], ["cbr-1000", "CBR 1000"]]],
  ["motorcycles", "bmw", [["s1000rr", "S1000RR"]]],
  ["motorcycles", "suzuki", [["gsx-r-1000", "GSX-R 1000"], ["rmz", "RMZ"]]],
  ["motorcycles", "tm", [["tm-250", "TM 250"]]],
  ["motorcycles", "talaria", [["komodo", "Komodo"], ["sting-r", "Sting R"]]],
  ["motorcycles", "can-am", [["ryker", "Ryker"]]],
  ["scooters", "yamaha", [["xmax", "XMAX"], ["tmax", "TMAX"]]],
  ["scooters", "honda", [["x-adv", "X-ADV"]]],
  ["scooters", "vespa", [["sprint", "Sprint 125"]]],
  ["jet-skis", "sea-doo", [
    ["spark", "Spark"],
    ["rxp", "RXP", [[2021, 2024]]],
    ["gtx-rxt", "RXT/GTX", [[2005, 2009], [2011, 2017], [2018, 2024]]],
    ["gti-gtr", "GTI/GTR", [[2006, 2009], [2010, 2016], [2017, 2024]]],
    ["gtr-230", "GTR 230"],
    ["wake-170", "Wake 170"],
  ]],
  ["jet-skis", "yamaha", [
    ["fx", "FX", [[2008, 2011], [2012, 2016], [2019, 2021]]],
    ["vx", "VX", [[2021, 2024]]],
    ["vxr-vxs", "VXR/VXS", [[2018, 2018]]],
    ["gp", "GP"], ["ex-deluxe", "EX Deluxe"], ["superjet", "SuperJet"], ["xlt", "XLT"], ["fzr", "FZR"], ["fzs", "FZS"],
  ]],
  ["jet-skis", "kawasaki", [["ultra", "Ultra"]]],
];

/** Brands listed without model names. */
const brandOnly: [categoryId: string, brandId: string][] = [
  ["atv", "segway"],
  ["motorcycles", "husqvarna"],
  ["motorcycles", "husaberg"],
  ["motorcycles", "gasgas"],
  ["motorcycles", "sherco"],
  ["motorcycles", "beta"],
  ["motorcycles", "ycf"],
  ["motorcycles", "surron"],
];

const model = (slug: string, brandId: string, categoryId: string, name: Name, years?: Years): Model => {
  const [he, en] = typeof name === "string" ? [name, name] : name;
  return {
    id: slug,
    slug,
    brandId,
    categoryId,
    name: { he, en },
    description: { he: `סט מדבקות בהתאמה ל-${he}.`, en: `A decal set designed for the ${en}.` },
    years,
  };
};

export const models: Model[] = [
  ...lineup.flatMap(([categoryId, brandId, list]) => list.map(([slug, name, years]) => model(slug, brandId, categoryId, name, years))),
  ...brandOnly.map(([categoryId, brandId]) => ({
    ...model(brandId, brandId, categoryId, brands.find((b) => b.id === brandId)!.name.en!),
    wholeBrand: true,
  })),
];
