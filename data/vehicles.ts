import type { Brand, Model } from "@/lib/types";

const brand = (id: string, he: string, en: string): Brand => ({
  id,
  slug: id,
  name: { he, en },
  description: { he: `ערכות גרפיקה לכלים של ${he}.`, en: `Graphic kits for ${en} vehicles.` },
});

export const brands: Brand[] = [
  brand("yamaha", "ימאהה", "Yamaha"),
  brand("honda", "הונדה", "Honda"),
  brand("polaris", "פולריס", "Polaris"),
  brand("can-am", "קאן-אם", "Can-Am"),
];

const model = (slug: string, brandId: string, categoryId: string, name: string, yearFrom: number, yearTo?: number): Model => ({
  id: slug,
  slug,
  brandId,
  categoryId,
  name: { he: name, en: name },
  description: { he: `ערכות גרפיקה בהתאמה ל-${name}.`, en: `Graphic kits designed for the ${name}.` },
  yearFrom,
  yearTo,
});

export const models: Model[] = [
  model("rzr-xp-1000", "polaris", "off-road", "RZR XP 1000", 2019, 2024),
  model("maverick-x3", "can-am", "off-road", "Maverick X3", 2018),
  model("raptor-700", "yamaha", "atv", "Raptor 700", 2013),
  model("outlander-650", "can-am", "atv", "Outlander 650", 2015, 2023),
  model("mt-07", "yamaha", "motorcycles", "MT-07", 2018),
  model("cbr-650r", "honda", "motorcycles", "CBR650R", 2019),
  model("tmax", "yamaha", "scooters", "TMAX", 2017),
  model("forza-350", "honda", "scooters", "Forza 350", 2021),
];
