import type { DoorOption, Kit, KitStyle, KitVariant, Localized } from "@/lib/types";
import { lamed } from "@/lib/hebrew";
import { fitDescription, pageTitle } from "@/lib/seo-text";
import doorPairs from "./doors.json";
import imported from "./imported-kits.json";
import kitSlugs from "./kit-slugs.json";
import { colors } from "./options";
import { featuredProducts } from "./featured";
import { dirtBikes, productBrands, productCategories, productModels, productVersions, wholeVersions } from "./product-models";
import products from "./products.json";
import { brands, models } from "./vehicles";

const pinned: Record<string, string> = kitSlugs;

/** Written by scripts/import-kits.mjs. */
type Imported = {
  kits: { designCode: string; model?: string; category?: string; style: string; variants: KitVariant[]; createdAt: string }[];
  /** Photos per model. One named after a design code belongs to that design only. */
  installed: Record<string, { src: string; designCode?: string }[]>;
};

export const kitSlug = (designCode: string) => designCode.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** "Full decal set for Maverick R" and 5: "maverick-r-full-decal-set-5", the vehicle first. */
function readableSlug(name: string, number: string) {
  const [, what, vehicle, rest = ""] = /^(.*) for (.*?)((?:,| \().*)?$/.exec(name) ?? [];
  return kitSlug(`${what ? `${vehicle.replace(/^the /, "")} ${what}${rest}` : name} ${number}`);
}

const vehicleMaterials = ["white", "chrome", "holographic"];
const vehicleFinishes = ["gloss", "matte", "glitter-color", "glitter-gold", "glitter-silver"];

const aliasLine = (modelId?: string) => {
  const alias = modelId && brands.find((b) => b.id === modelById(modelId).brandId)!.alias;
  return alias ? ` מתאים לאופנוע ים של ${alias}.` : "";
};

/** `modelId` when the design is drawn for one model. */
const fitting = (name: Localized, modelId?: string): Localized => ({
  he: `${name.he}: ${modelId ? "עוצבה לפי הדגם, וייתכנו הבדלים קטנים בהתאמה. " : ""}כולל למינציה והוראות התקנה.${aliasLine(modelId)}`,
  en: `${name.en}: ${modelId ? "designed for this model; small differences in fit are possible. " : ""}Comes with lamination and fitting instructions.`,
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

/** Accessories the business sells beside the CRM export. No price or photo yet. */
const realProducts: [designCode: string, categoryId: string, he: string, en: string][] = [
  ["ACC-X3-ROOF", "accessories", "גג ל-Maverick X3", "Maverick X3 roof"],
  ["ACC-SEADOO-COOLER", "accessories", "ערכת צידנית ל-Sea-Doo", "Sea-Doo cooler kit"],
  ["ACC-TROLLEY", "accessories", "ערכת עגלה", "Trolley kit"],
];

type Draft = Omit<Kit, "id" | "slug" | "isFeatured" | "createdAt"> & { createdAt?: string };

/** Where a product of the customer's catalog is listed. */
function placeOf({ category, models: names }: (typeof products)[number]) {
  const categoryId = productCategories[category] ?? category;
  const inCategory = models.filter((m) => m.categoryId === categoryId);
  // No vehicle named: the whole category, which among motorcycles means dirt or street.
  if (names.length === 0) {
    const all = category === "dirt-bikes" || category === "street-bikes" ? inCategory.filter((m) => dirtBikes.has(m.id) === (category === "dirt-bikes")) : inCategory;
    return { categoryId, modelIds: all.map((m) => m.id), general: true };
  }
  // A whole brand's product is for no particular model page.
  const brandId = names.map((name) => productBrands[name]).find(Boolean);
  if (brandId) {
    if (!inCategory.some((m) => m.brandId === brandId)) throw new Error(`No models of "${brandId}" in ${categoryId}`);
    return { categoryId, modelIds: [], brandId };
  }
  const ids = names.flatMap((name) => {
    const found = productModels[name] ?? [];
    if (found.length === 0 || found.some((id) => !inCategory.some((m) => m.id === id))) throw new Error(`No model in ${categoryId} for "${name}"`);
    return found;
  });
  const modelIds = [...new Set(ids)];
  return { categoryId, modelIds, ...versionsOf(names, modelIds) };
}

/** The versions a product names, and whether a buyer has to confirm theirs is one of them. */
function versionsOf(names: string[], modelIds: string[]) {
  let confirmVersion = false;
  let versioned = false;
  const versions = modelIds.flatMap((id) => {
    const model = modelById(id);
    const here = names.filter((name) => productModels[name].includes(id));
    const found = here.map((name) => {
      const label = productVersions[name];
      return label && (label !== model.name.en || wholeVersions[id]) ? label : undefined;
    });
    // One name for the model as a whole covers all its versions.
    if (found.some((label) => !label)) return [model.name.en!];
    versioned = true;
    if (!wholeVersions[id]?.every((version) => found.includes(version))) confirmVersion = true;
    return found as string[];
  });
  return versioned ? { versions: [...new Set(versions)], ...(confirmVersion ? { confirmVersion } : {}) } : {};
}

/** "Name (2012–2018)", which tells apart sets of the same model. */
function productName({ nameHe, nameEn, yearFrom, yearTo }: (typeof products)[number]): Localized {
  if (!yearFrom || nameEn.includes(String(yearFrom))) return { he: nameHe, en: nameEn };
  const range = yearTo ? `${yearFrom}–${yearTo}` : undefined;
  return { he: `${nameHe} (${range ?? `משנת ${yearFrom}`})`, en: `${nameEn} (${range ?? `${yearFrom} on`})` };
}

/** Page titles stop at 60 characters. The end tells sets apart, so the middle gives way. */
const shortTitle = (name: string) => (name.length <= 60 ? pageTitle(name) : `${name.slice(0, 36).replace(/\s+\S*$/, "")}… ${name.slice(-22).replace(/^\S*\s+/, "")}`);

const decal = new Set(["set", "oem", "addon", "part", "bundle"]);

const codeOf = (id: number) => `AKR-${id}`;

/** The two products that are one set without and with door completion, if this is the first of them. */
function doorsOf(id: number): DoorOption[] | undefined {
  const pair = doorPairs.find((p) => p.without === id);
  if (!pair) return undefined;
  return (["without", "with"] as const).map((option) => {
    const product = products.find((p) => p.id === pair[option])!;
    return { id: option, catalogId: product.id, designCode: codeOf(product.id), name: productName(product), price: product.priceIls! };
  });
}

/** An add-on that is now a choice on the set itself is not offered with it again. It is still sold alone. */
function extraFor(id: number, addsTo: number[]) {
  const left = addsTo.filter((to) => !doorPairs.some((p) => p.addOn === id && p.without === to));
  return left.length ? { addsTo: left } : {};
}

function fromProduct(product: (typeof products)[number]): Draft {
  const { id, type, priceIls } = product;
  const price = priceIls ?? undefined;
  const designCode = codeOf(id);
  const doors = doorsOf(id);
  const full = productName(product);
  // One card and page for both, so the name says nothing about the doors.
  const name = doors ? { he: full.he.replace(/, ללא השלמת דלתות$/, ""), en: full.en!.replace(/, without door completion$/, "") } : full;
  const priceHe = doors ? `${doors[0].price} ₪ ללא דלתות, ${doors[1].price} ₪ כולל השלמת דלתות` : `מחיר: ${price} ₪ כולל מע״מ`;
  const priceEn = doors ? `${doors[0].price} ILS without doors, ${doors[1].price} ILS with door completion` : `Price: ${price} ILS including VAT`;
  const place = placeOf(product);
  const own = !place.general && place.modelIds.length === 1 ? place.modelIds[0] : undefined;
  const isDecal = decal.has(type);
  return {
    ...place,
    catalogId: id,
    type: type === "set" || type === "oem" ? type : "item",
    designCode,
    isSample: false,
    ...("yearFrom" in product && product.yearFrom ? { years: [(product.yearTo ? [product.yearFrom, product.yearTo] : [product.yearFrom]) as [number, number?]] } : {}),
    ...("addsTo" in product ? extraFor(id, product.addsTo!) : {}),
    ...(doors ? { doors } : {}),
    name,
    description: type === "set" || type === "oem" ? fitting(name, own) : { he: `${name.he}. לפרטים ולהתאמה דברו איתנו.`, en: `${name.en}. Contact us for details and fit.` },
    seoTitle: { he: shortTitle(name.he), en: shortTitle(name.en!) },
    seoDescription: {
      he: fitDescription(`${name.he}.`, price === undefined ? "מחיר לפי הצעה." : `${priceHe}.`, "לפרטים, להתאמה ולהזמנה שלחו לנו הודעה בוואטסאפ.", "איסוף עצמי או משלוח.", ...(price === undefined ? [] : ["אספקה תוך 1-4 ימי עסקים."]), `קוד ${designCode}.`, "מבית AKRISH."),
      en: fitDescription(`${name.en}.`, price === undefined ? "Price on request." : `${priceEn}.`, "For details, fit and ordering, message us on WhatsApp.", "Pickup or shipping.", ...(price === undefined ? [] : ["Supply in 1-4 business days."]), `Code ${designCode}.`, "By AKRISH."),
    },
    variants: [],
    style: type === "oem" ? "oem" : type === "set" ? "regular" : undefined,
    flatImage: "",
    installedPhotos: [],
    price,
    isCustomMade: false,
    materialIds: isDecal ? vehicleMaterials : [],
    finishIds: isDecal ? vehicleFinishes : [],
    createdAt: "2026-12-24",
  };
}

type DemoDesign = {
  designCode: string;
  he: string;
  en: string;
  style: KitStyle;
  /** "<body>-<accent>", the default first. The render scripts draw the same list. */
  colors: string[];
  /** The catalog product this is a design of, which gives the price. */
  product: number;
  /** The one model in the picture, where the product fits others too. */
  model?: string;
};

/**
 * Designs shown on demo pictures, so they stay marked as samples; the prices are the real ones.
 * Product 1 is sold as its two designs only (scripts/demo-kits/render.py). The others are also
 * listed as the product itself, without a picture (scripts/demo-kits/vehicles.py).
 */
const demoDesigns: DemoDesign[] = [
  { product: 1, designCode: "SAMPLE-001", he: "להב", en: "Blade", style: "regular", colors: ["black-red", "white-blue", "black-green", "sand-black", "gray-orange", "blue-white", "green-yellow", "red-black"] },
  { product: 1, designCode: "SAMPLE-002", he: "קניון", en: "Canyon", style: "carbon", colors: ["white-blue", "black-yellow", "sand-red", "blue-white", "gray-orange", "green-black", "white-red", "black-green"] },
  { product: 22, model: "raptor-700", designCode: "SAMPLE-040", he: "טופר", en: "Talon", style: "regular", colors: ["black-red", "white-blue", "orange-black", "green-white"] },
  { product: 6, model: "rzr-900-xp", designCode: "SAMPLE-041", he: "דיונה", en: "Dune", style: "regular", colors: ["black-orange", "white-red", "blue-white", "green-black"] },
  { product: 46, model: "spark", designCode: "SAMPLE-042", he: "גל", en: "Wake", style: "regular", colors: ["white-blue", "black-orange", "red-white", "blue-yellow"] },
  { product: 2, model: "rzr-1000-xp-turbo", designCode: "SAMPLE-043", he: "ברק", en: "Bolt", style: "regular", colors: ["black-yellow", "white-orange", "blue-white", "red-black"] },
  { product: 32, model: "r7", designCode: "SAMPLE-044", he: "חץ", en: "Arrow", style: "regular", colors: ["black-red", "white-blue", "red-white", "blue-yellow"] },
  { product: 24, model: "yz", designCode: "SAMPLE-045", he: "צור", en: "Flint", style: "regular", colors: ["black-red", "white-blue", "blue-yellow", "red-white"] },
  { product: 32, model: "cbr-600", designCode: "SAMPLE-046", he: "גחלת", en: "Ember", style: "regular", colors: ["black-red", "white-red", "blue-white", "black-yellow"] },
  { product: 99, model: "rzr-pro", designCode: "SAMPLE-047", he: "רכס", en: "Ridge", style: "regular", colors: ["blue-white", "black-orange", "white-red", "black-green"] },
  { product: 43, model: "gtx-rxt", designCode: "SAMPLE-048", he: "גאות", en: "Tide", style: "regular", colors: ["black-orange", "white-red", "blue-white", "black-yellow"] },
];

function fromDesign({ product: id, model, designCode, he, en, style, colors: versions }: DemoDesign): Draft {
  const designed = products.find((p) => p.id === id)!;
  const place = placeOf(designed);
  const modelIds = model ? [model] : place.modelIds;
  const name = { he: `סט מדבקות ${he} ${lamed(modelName(modelIds[0]).he)}`, en: `${en} decal set for ${modelName(modelIds[0]).en}` };
  const price = designed.priceIls!;
  const variants: KitVariant[] = versions.map((color) => ({ color, image: `/images/demo/${designCode}_${color}_full.webp`, price }));
  return {
    catalogId: designed.id,
    type: "set" as const,
    designCode,
    isSample: true,
    categoryId: place.categoryId,
    modelIds,
    ...("yearFrom" in designed && designed.yearFrom ? { years: [[designed.yearFrom, designed.yearTo ?? undefined] as [number, number?]] } : {}),
    name,
    description: fitting(name, modelIds[0]),
    ...setSeo(name, undefined, designCode),
    variants,
    style,
    flatImage: variants[0].image,
    installedPhotos: [],
    price,
    isCustomMade: false,
    materialIds: vehicleMaterials,
    finishIds: vehicleFinishes,
    createdAt: "2026-12-24",
  };
}

/** Sold only as its designs. */
const DESIGNS_ONLY = 1;

// A product for particular vehicles comes before one for a whole category or brand.
const fromCatalog = products.filter((p) => p.id !== DESIGNS_ONLY && !doorPairs.some((pair) => pair.with === p.id)).map(fromProduct).sort((a, b) => Number(Boolean(a.general)) - Number(Boolean(b.general)));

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
    modelIds: entry.model ? [entry.model] : [],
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

const fromReal: Draft[] = realProducts.map(([designCode, categoryId, he, en]) => ({
  designCode,
  isSample: false,
  categoryId,
  modelIds: [],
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

export const kits: Kit[] = [
  ...demoDesigns.filter((d) => d.product === DESIGNS_ONLY).map(fromDesign),
  ...fromCatalog,
  ...fromImport,
  ...fromReal,
  // After the catalog, so that a product looked up by its number is the product itself.
  ...demoDesigns.filter((d) => d.product !== DESIGNS_ONLY).map(fromDesign),
].map((kit) => ({
  ...kit,
  id: kitSlug(kit.designCode),
  // An address already published stays when a name changes: data/kit-slugs.json.
  slug: pinned[kitSlug(kit.designCode)] ?? readableSlug(kit.name.en!, String((!kit.isSample && kit.catalogId) || kitSlug(kit.designCode))),
  isFeatured: kit.isSample || featuredProducts.includes(kit.catalogId ?? 0),
  createdAt: kit.createdAt ?? "2026-12-24",
}));
