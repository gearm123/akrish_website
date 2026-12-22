import type { Kit, KitStyle, Localized } from "@/lib/types";
import imported from "./imported-kits.json";
import { brands, models } from "./vehicles";

/** Written by scripts/import-kits.mjs. */
type Imported = {
  kits: { designCode: string; model?: string; category?: string; colorGroup: string; style: string; flatImage: string; createdAt: string }[];
  /** Photos per model. One named after a design code belongs to that design only. */
  installed: Record<string, { src: string; designCode?: string }[]>;
};

export const kitSlug = (designCode: string) => designCode.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const vehicleMaterials = ["white", "chrome", "holographic"];
const vehicleFinishes = ["gloss", "matte", "glitter-color", "glitter-gold", "glitter-silver"];

const fitting = (name: Localized): Localized => ({
  he: `${name.he}: עוצבה לפי הדגם, וייתכנו הבדלים קטנים בהתאמה. כולל למינציה והוראות התקנה.`,
  en: `${name.en}: designed for this model; small differences in fit are possible. Comes with lamination and fitting instructions.`,
});

function seo(name: Localized) {
  return {
    seoTitle: { he: `${name.he} | AKRISH`, en: `${name.en} | AKRISH` },
    seoDescription: { he: `${name.he}. בחירת חומר וגימור.`, en: `${name.en}. Choose your material and finish.` },
  };
}

const modelById = (id: string) => models.find((m) => m.id === id)!;
const modelName = (id: string) => {
  const model = modelById(id);
  const brand = brands.find((b) => b.id === model.brandId)!;
  return model.wholeBrand ? { he: brand.name.he, en: brand.name.en! } : { he: model.name.he, en: model.name.en! };
};

// SAMPLE KITS: names, design codes and prices are made up. Remove before going live.
type VehicleSample = [modelId: string, he: string, en: string, colorGroup: string, style: KitStyle, price: number];

const vehicleSamples: VehicleSample[] = [
  ["maverick-x3", "להב", "Blade", "red", "regular", 2390],
  ["maverick-x3", "קניון", "Canyon", "blue", "carbon", 2150],
  ["maverick-x3", "צל", "Shadow", "black", "oem", 1980],
  ["rzr-pro", "סערה", "Storm", "orange", "regular", 1890],
  ["rzr-pro", "דיונה", "Dune", "yellow", "special", 2150],
  ["wildcat-xx", "רכס", "Ridge", "green", "regular", 1790],
  ["krx-1000", "צפע", "Viper", "green", "carbon", 1850],
  ["yfz-450r", "טופר", "Claw", "blue", "oem", 990],
  ["yfz-450r", "גחלת", "Ember", "red", "regular", 940],
  ["yfz-450r", "צור", "Flint", "gray", "partial", 590],
  ["raptor-700", "שביל", "Trail", "yellow", "regular", 1090],
  ["raptor-700", "בז", "Falcon", "white", "special", 1190],
  ["tr300", "נווד", "Nomad", "orange", "regular", 890],
  ["zx-10", "שיא", "Apex", "green", "oem", 890],
  ["zx-10", "אשד", "Rapid", "black", "carbon", 950],
  ["mt-07", "לילה", "Night", "blue", "regular", 790],
  ["mt-07", "רעש", "Quake", "purple", "special", 850],
  ["tmax", "אורבן", "Urban", "gray", "regular", 690],
  ["xmax", "מיראז'", "Mirage", "black", "partial", 450],
  ["spark", "גל", "Wave", "blue", "regular", 990],
  ["spark", "קצף", "Foam", "pink", "special", 1090],
  ["vx", "גאות", "Tide", "red", "oem", 1150],
];

type ProductSample = [categoryId: string, he: string, en: string, colorGroup: string, price: number, isCustomMade: boolean, hasOptions: boolean];

const productSamples: ProductSample[] = [
  ["kids", "ערכת כוכב לטרקטורון ילדים", "Star kit for a kids ATV", "pink", 390, false, true],
  ["kids", "ערכת ברק לאופנוע ילדים", "Lightning kit for a kids dirt bike", "green", 350, false, true],
  ["e-scooters", "ערכת קווי עיר לקורקינט", "City lines e-scooter kit", "blue", 290, false, true],
  ["e-scooters", "ערכת ניאון לקורקינט", "Neon e-scooter kit", "green", 320, false, true],
  ["vehicle-branding", "ערכת מיתוג לרכב מסחרי", "Commercial van branding kit", "blue", 2400, true, true],
  ["vehicle-branding", "ערכת מיתוג לצי רכבים", "Fleet branding kit", "red", 5200, true, true],
  ["boat-mats", "שטיח סיפון דמוי טיק", "Teak-look deck mat", "orange", 1450, true, false],
  ["boat-mats", "שטיח למשטח הרחצה", "Swim platform mat", "blue", 890, true, false],
  ["accessories", "ערכת כלים להתקנה", "Fitting tool set", "yellow", 120, false, false],
  ["accessories", "תרסיס ניקוי למדבקות", "Decal cleaning spray", "blue", 60, false, false],
  // Added at the end so earlier design codes and URLs stay the same.
  ["scooters", "ערכת רחוב לקטנוע", "Street scooter kit", "red", 650, false, true],
  ["scooters", "ערכת פסים לקטנוע", "Stripe scooter kit", "green", 590, false, true],
  ["e-scooters", "ערכת פחמן לקורקינט", "Carbon e-scooter kit", "orange", 340, false, true],
  ["e-scooters", "ערכת גרפיטי לקורקינט", "Graffiti e-scooter kit", "yellow", 310, false, true],
  ["kids", "ערכת מרוץ לקארט ילדים", "Race kit for a kids go-kart", "red", 380, false, true],
  ["kids", "ערכת חלל לטרקטורון ילדים", "Space kit for a kids ATV", "blue", 390, false, true],
  ["jet-skis", "ערכת אדוה לאופנוע ים", "Ripple jet ski kit", "green", 990, false, true],
];

/** Products the business sells. No price or photo yet: price on request, and a plain box for the picture. */
const realProducts: [designCode: string, categoryId: string, he: string, en: string][] = [
  ["MAT-JETSKI", "boat-mats", "שטיחים לאופנוע ים", "Jet ski mats"],
  ["ACC-X3-ROOF", "accessories", "גג ל-Maverick X3", "Maverick X3 roof"],
  ["ACC-SEADOO-COOLER", "accessories", "ערכת צידנית ל-Sea-Doo", "Sea-Doo cooler kit"],
  ["ACC-TROLLEY", "accessories", "ערכת עגלה", "Trolley kit"],
];

type Draft = Omit<Kit, "id" | "slug" | "isFeatured" | "createdAt"> & { createdAt?: string };

const placeholderImage = (colorGroup: string) =>
  `/images/kit-${["red", "blue", "green", "orange", "yellow"].includes(colorGroup) ? colorGroup : "blue"}.jpg`;

const sample = (n: number) => ({
  designCode: `SAMPLE-${String(n).padStart(3, "0")}`,
  isSample: true,
});

const fromVehicles: Draft[] = vehicleSamples.map(([modelId, he, en, colorGroup, style, price], i) => {
  const name = { he: `ערכת ${he} ל-${modelName(modelId).he}`, en: `${en} kit for ${modelName(modelId).en}` };
  return {
    ...sample(i + 1),
    modelId,
    categoryId: modelById(modelId).categoryId,
    name,
    description: fitting(name),
    ...seo(name),
    colorGroup,
    style,
    flatImage: placeholderImage(colorGroup),
    installedPhotos: ["/images/vehicle.jpg", "/images/banner.jpg"],
    price,
    isCustomMade: i % 5 === 1,
    materialIds: vehicleMaterials,
    finishIds: vehicleFinishes,
  };
});

const fromProducts: Draft[] = productSamples.map(([categoryId, he, en, colorGroup, price, isCustomMade, hasOptions], i) => ({
  ...sample(vehicleSamples.length + i + 1),
  categoryId,
  name: { he, en },
  description: { he: `${he}. טקסט זמני לתיאור המוצר.`, en: `${en}. Placeholder product description.` },
  seoTitle: { he: `${he} | AKRISH`, en: `${en} | AKRISH` },
  seoDescription: { he: `${he}. פרטים ומחיר.`, en: `${en}. Details and price.` },
  colorGroup,
  flatImage: placeholderImage(colorGroup),
  installedPhotos: [],
  price,
  isCustomMade,
  materialIds: hasOptions ? vehicleMaterials : [],
  finishIds: hasOptions ? ["gloss", "matte"] : [],
}));

const { kits: importedKits, installed } = imported as Imported;

const fromImport: Draft[] = importedKits.map((entry) => {
  const folder = entry.model ?? entry.category!;
  const vehicle = entry.model ? modelName(entry.model) : undefined;
  const name = vehicle
    ? { he: `ערכת גרפיקה ל-${vehicle.he} ${entry.designCode}`, en: `${vehicle.en} graphics kit ${entry.designCode}` }
    : { he: `ערכת גרפיקה ${entry.designCode}`, en: `Graphics kit ${entry.designCode}` };
  return {
    designCode: entry.designCode,
    isSample: false,
    modelId: entry.model,
    categoryId: entry.model ? modelById(entry.model).categoryId : entry.category!,
    name,
    description: fitting(name),
    ...seo(name),
    colorGroup: entry.colorGroup,
    style: entry.style as KitStyle,
    flatImage: entry.flatImage,
    installedPhotos: (installed[folder] ?? [])
      .filter((photo) => !photo.designCode || photo.designCode === entry.designCode)
      .map((photo) => photo.src),
    isCustomMade: false,
    materialIds: vehicleMaterials,
    finishIds: vehicleFinishes,
    createdAt: entry.createdAt,
  };
});

/** Sample kits shown on the home page. */
const featured = new Set([1, 4, 8, 14, 16, 18, 20, 23, 25].map((n) => sample(n).designCode));

const fromReal: Draft[] = realProducts.map(([designCode, categoryId, he, en]) => ({
  designCode,
  isSample: false,
  categoryId,
  name: { he, en },
  description: { he: `${he}. לפרטים ולמחיר דברו איתנו.`, en: `${en}. Contact us for details and a price.` },
  seoTitle: { he: `${he} | AKRISH`, en: `${en} | AKRISH` },
  seoDescription: { he: `${he} של AKRISH. לפרטים ולמחיר דברו איתנו.`, en: `${en} by AKRISH. Contact us for details and a price.` },
  flatImage: "",
  installedPhotos: [],
  isCustomMade: false,
  materialIds: [],
  finishIds: [],
  createdAt: "2026-12-22",
}));

export const kits: Kit[] = [...fromVehicles, ...fromProducts, ...fromImport, ...fromReal].map((kit, index) => ({
  ...kit,
  id: kitSlug(kit.designCode),
  slug: kitSlug(kit.designCode),
  isFeatured: featured.has(kit.designCode),
  createdAt: kit.createdAt ?? new Date(Date.UTC(2026, 0, 1 + index * 7)).toISOString().slice(0, 10),
}));
