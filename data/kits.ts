import { coverages, type Kit, type KitStyle, type KitVariant, type Localized } from "@/lib/types";
import { lamed } from "@/lib/hebrew";
import { fitDescription, pageTitle } from "@/lib/seo-text";
import imported from "./imported-kits.json";
import { colors } from "./options";
import { brands, models } from "./vehicles";

/** Written by scripts/import-kits.mjs. */
type Imported = {
  kits: { designCode: string; model?: string; category?: string; style: string; variants: KitVariant[]; createdAt: string }[];
  /** Photos per model. One named after a design code belongs to that design only. */
  installed: Record<string, { src: string; designCode?: string }[]>;
};

export const kitSlug = (designCode: string) => designCode.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const vehicleMaterials = ["white", "chrome", "holographic"];
const vehicleFinishes = ["gloss", "matte", "glitter-color", "glitter-gold", "glitter-silver"];

const aliasLine = (modelId?: string) => {
  const alias = modelId && brands.find((b) => b.id === modelById(modelId).brandId)!.alias;
  return alias ? ` מתאים לאופנוע ים של ${alias}.` : "";
};

const fitting = (name: Localized, modelId?: string): Localized => ({
  he: `${name.he}: עוצבה לפי הדגם, וייתכנו הבדלים קטנים בהתאמה. כולל למינציה והוראות התקנה.${aliasLine(modelId)}`,
  en: `${name.en}: designed for this model; small differences in fit are possible. Comes with lamination and fitting instructions.`,
});

/** `extra` tells apart kits whose names are alike; each language gets what fits in 155 characters. */
function seo(name: Localized, he: string[], en: string[]) {
  return {
    seoTitle: { he: pageTitle(name.he), en: pageTitle(name.en!) },
    seoDescription: { he: fitDescription(`${name.he}.`, ...he), en: fitDescription(`${name.en}.`, ...en) },
  };
}

const colorName = (id: string) => colors.find((c) => c.id === id)!.name;

/** For a decal set: what can be chosen, and how to order. Without one main colour it says there are several. */
const setSeo = (name: Localized, colorGroup: string | undefined, code: string) =>
  seo(
    name,
    [colorGroup ? `צבע ראשי ${colorName(colorGroup).he}.` : "כמה צבעים לבחירה.", "בוחרים חומר וגימור, מבקשים שינוי צבעים או לוגו ומצרפים 2 תמונות.", "אספקה תוך 1-4 ימי עסקים.", `קוד ${code}.`],
    [colorGroup ? `Main colour: ${colorName(colorGroup).en!.toLowerCase()}.` : "Several colours to choose from.", "Choose material and finish, ask for colour or logo changes, add 2 photos.", "Supply in 1-4 business days.", `Code ${code}.`],
  );

const modelById = (id: string) => models.find((m) => m.id === id)!;
const modelName = (id: string) => {
  const model = modelById(id);
  const brand = brands.find((b) => b.id === model.brandId)!;
  if (model.wholeBrand) return { he: brand.name.he, en: brand.name.en! };
  // A brand with a second spelling is named in full, so that titles carry it.
  const full = (name: string) => (brand.alias ? `${brand.name.en} ${name}` : name);
  return { he: full(model.name.he), en: full(model.name.en!) };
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
  ["kids", "סט מדבקות כוכב לטרקטורון ילדים", "Star decal set for a kids ATV", "pink", 390, false, true],
  ["kids", "סט מדבקות ברק לאופנוע ילדים", "Lightning decal set for a kids dirt bike", "green", 350, false, true],
  ["e-scooters", "סט מדבקות קווי עיר לקורקינט", "City lines e-scooter decal set", "blue", 290, false, true],
  ["e-scooters", "סט מדבקות ניאון לקורקינט", "Neon e-scooter decal set", "green", 320, false, true],
  ["vehicle-branding", "סט מדבקות מיתוג לרכב מסחרי", "Commercial van branding decal set", "blue", 2400, true, true],
  ["vehicle-branding", "סט מדבקות מיתוג לצי רכבים", "Fleet branding decal set", "red", 5200, true, true],
  ["boat-mats", "שטיח סיפון דמוי טיק", "Teak-look deck mat", "orange", 1450, true, false],
  ["boat-mats", "שטיח למשטח הרחצה", "Swim platform mat", "blue", 890, true, false],
  ["accessories", "ערכת כלים להתקנה", "Fitting tool set", "yellow", 120, false, false],
  ["accessories", "תרסיס ניקוי למדבקות", "Decal cleaning spray", "blue", 60, false, false],
  // Added at the end so earlier design codes and URLs stay the same.
  ["scooters", "סט מדבקות רחוב לקטנוע", "Street scooter decal set", "red", 650, false, true],
  ["scooters", "סט מדבקות פסים לקטנוע", "Stripe scooter decal set", "green", 590, false, true],
  ["e-scooters", "סט מדבקות פחמן לקורקינט", "Carbon e-scooter decal set", "orange", 340, false, true],
  ["e-scooters", "סט מדבקות גרפיטי לקורקינט", "Graffiti e-scooter decal set", "yellow", 310, false, true],
  ["kids", "סט מדבקות מרוץ לקארט ילדים", "Race decal set for a kids go-kart", "red", 380, false, true],
  ["kids", "סט מדבקות חלל לטרקטורון ילדים", "Space decal set for a kids ATV", "blue", 390, false, true],
  ["jet-skis", "סט מדבקות אדוה לאופנוע ים", "Ripple jet ski decal set", "green", 990, false, true],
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

/**
 * The two demo designs, drawn on one vehicle by scripts/demo-kits/render.py, in four
 * two-colour versions and two coverages each. Prices are samples.
 */
const demoPrices: Record<string, Record<(typeof coverages)[number], number>> = {
  "SAMPLE-001": { full: 2390, partial: 1590 },
  "SAMPLE-002": { full: 2150, partial: 1390 },
};
/** "<body>-<accent>", the default first. render.py draws the same list. */
const demoColors: Record<string, string[]> = {
  "SAMPLE-001": ["black-red", "white-blue", "black-green", "sand-black", "gray-orange", "blue-white", "green-yellow", "red-black"],
  "SAMPLE-002": ["white-blue", "black-yellow", "sand-red", "blue-white", "gray-orange", "green-black", "white-red", "black-green"],
};

const demoVariants = (code: string): KitVariant[] | undefined =>
  demoColors[code]?.flatMap((color) =>
    coverages.map((coverage) => ({ color, coverage, image: `/images/demo/${code}_${color}_${coverage}.webp`, price: demoPrices[code][coverage] })),
  );

const fromVehicles: Draft[] = vehicleSamples.map(([modelId, he, en, colorGroup, style, price], i) => {
  const name = { he: `סט מדבקות ${he} ${lamed(modelName(modelId).he)}`, en: `${en} decal set for ${modelName(modelId).en}` };
  const { designCode } = sample(i + 1);
  // SAMPLE-021 (Sea-Doo) has no confirmed photo, so it shows the plain tile.
  const flat = designCode === "SAMPLE-021" ? "" : placeholderImage(colorGroup);
  const variants = demoVariants(designCode) ?? [{ color: colorGroup, image: flat, price }];
  return {
    ...sample(i + 1),
    modelId,
    categoryId: modelById(modelId).categoryId,
    name,
    description: fitting(name, modelId),
    ...setSeo(name, variants.length > 1 ? undefined : colorGroup, designCode),
    variants,
    style,
    flatImage: variants[0].image,
    installedPhotos: ["/images/vehicle.jpg", "/images/banner.jpg"],
    price: variants[0].price,
    isCustomMade: i % 5 === 1,
    materialIds: vehicleMaterials,
    finishIds: vehicleFinishes,
  };
});

const fromProducts: Draft[] = productSamples.map(([categoryId, he, en, colorGroup, price, isCustomMade, hasOptions], i) => ({
  ...sample(vehicleSamples.length + i + 1),
  categoryId,
  name: { he, en },
  // Nothing more is known about a made-up product than what can be chosen for it.
  description: hasOptions
    ? { he: `${he}: אפשר לבקש שינוי צבעים, ולהוסיף לוגו, שם או מספר.`, en: `${en}: ask for colour changes, and add a logo, name or number.` }
    : { he: `${he}: לפרטים דברו איתנו.`, en: `${en}: contact us for details.` },
  ...(hasOptions
    ? setSeo({ he, en }, colorGroup, sample(vehicleSamples.length + i + 1).designCode)
    : seo(
        { he, en },
        [`צבע ${colorName(colorGroup).he}.`, "מוצר לדוגמה מהקטלוג של AKRISH.", "לפרטים, להתאמה ולמחיר שלחו לנו הודעה בוואטסאפ.", "איסוף עצמי או משלוח."],
        [`Colour: ${colorName(colorGroup).en!.toLowerCase()}.`, "A sample product in the AKRISH catalogue.", "For details, fit and price, message us on WhatsApp.", "Pickup or shipping."],
      )),
  variants: [{ color: colorGroup, image: placeholderImage(colorGroup), price }],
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
    ? { he: `סט מדבקות ${entry.designCode} ${lamed(vehicle.he)}`, en: `${entry.designCode} decal set for ${vehicle.en}` }
    : { he: `סט מדבקות ${entry.designCode}`, en: `${entry.designCode} decal set` };
  return {
    designCode: entry.designCode,
    isSample: false,
    modelId: entry.model,
    categoryId: entry.model ? modelById(entry.model).categoryId : entry.category!,
    name,
    description: fitting(name, entry.model),
    ...setSeo(name, entry.variants.length > 1 ? undefined : entry.variants[0].color, entry.designCode),
    variants: entry.variants,
    style: entry.style as KitStyle,
    flatImage: entry.variants[0].image,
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
  ...seo(
    { he, en },
    ["מוצר של AKRISH, עם מחיר לפי הצעה.", "לפרטים, להתאמה ולמחיר שלחו לנו הודעה בוואטסאפ.", "איסוף עצמי או משלוח.", `קוד ${designCode}.`],
    ["An AKRISH product, priced on request.", "For details, fit and a price, message us on WhatsApp.", "Pickup or shipping.", `Code ${designCode}.`],
  ),
  variants: [],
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
