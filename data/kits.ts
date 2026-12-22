import type { Kit } from "@/lib/types";
import { models } from "./vehicles";

// PLACEHOLDER PRICES: every `price` below is made up. Replace before going live.
type Seed = [slug: string, modelId: string, he: string, en: string, price: number, isCustomMade: boolean, colorIds: string[]];

/** Eleven more designs per off-road model, so listings have a second page. */
function offRoad(modelId: string, modelName: string, prefix: string): Seed[] {
  const designs = [
    ["canyon", "קניון", "Canyon"], ["ember", "גחלת", "Ember"], ["ridge", "רכס", "Ridge"], ["viper", "צפע", "Viper"],
    ["shadow", "צל", "Shadow"], ["flint", "צור", "Flint"], ["rapid", "אשד", "Rapid"], ["falcon", "בז", "Falcon"],
    ["mirage", "מיראז'", "Mirage"], ["quake", "רעש", "Quake"], ["nomad", "נווד", "Nomad"],
  ];
  const palette = ["red", "blue", "green", "orange", "yellow"];
  return designs.map(([id, he, en], i) => [
    `${prefix}-${id}`,
    modelId,
    `ערכת ${he} ל-${modelName}`,
    `${en} kit for ${modelName}`,
    1490 + ((i * 7) % 11) * 90 /* PLACEHOLDER */,
    i % 4 === 0,
    [palette[i % 5], palette[(i + 2) % 5]],
  ]);
}

const seeds: Seed[] = [
  ["rzr-storm", "rzr-xp-1000", "ערכת סערה ל-RZR XP 1000", "Storm kit for RZR XP 1000", 1890 /* PLACEHOLDER */, false, ["red", "blue", "orange"]],
  ["rzr-dune", "rzr-xp-1000", "ערכת דיונה ל-RZR XP 1000", "Dune kit for RZR XP 1000", 2150 /* PLACEHOLDER */, true, ["yellow", "orange"]],
  ["maverick-blade", "maverick-x3", "ערכת להב ל-Maverick X3", "Blade kit for Maverick X3", 2390 /* PLACEHOLDER */, false, ["red", "green"]],
  ["raptor-claw", "raptor-700", "ערכת טופר ל-Raptor 700", "Claw kit for Raptor 700", 990 /* PLACEHOLDER */, false, ["blue", "red", "yellow"]],
  ["outlander-trail", "outlander-650", "ערכת שביל ל-Outlander 650", "Trail kit for Outlander 650", 1190 /* PLACEHOLDER */, false, ["green", "orange"]],
  ["mt07-night", "mt-07", "ערכת לילה ל-MT-07", "Night kit for MT-07", 790 /* PLACEHOLDER */, false, ["blue", "yellow"]],
  ["cbr-apex", "cbr-650r", "ערכת שיא ל-CBR650R", "Apex kit for CBR650R", 850 /* PLACEHOLDER */, true, ["red", "orange"]],
  ["tmax-urban", "tmax", "ערכת אורבן ל-TMAX", "Urban kit for TMAX", 690 /* PLACEHOLDER */, false, ["orange", "blue", "green"]],
  ...offRoad("rzr-xp-1000", "RZR XP 1000", "rzr"),
  ...offRoad("maverick-x3", "Maverick X3", "maverick"),
];

const vehicleKits = seeds.map(([slug, modelId, he, en, price, isCustomMade, colorIds]) => ({
  id: slug,
  slug,
  modelId,
  categoryId: models.find((m) => m.id === modelId)!.categoryId,
  name: { he, en },
  description: {
    he: `${he}: עוצבה לפי הדגם, וייתכנו הבדלים קטנים בהתאמה. כולל למינציה והוראות התקנה.`,
    en: `${en}: designed for this model; small differences in fit are possible. Comes with lamination and fitting instructions.`,
  },
  seoTitle: { he: `${he} | AKRISH`, en: `${en} | AKRISH` },
  seoDescription: {
    he: `${he}. בחירת צבע, חומר וגימור.`,
    en: `${en}. Choose your colour, material and finish.`,
  },
  price,
  isCustomMade,
  materialIds: ["white", "chrome", "holographic"],
  finishIds: ["gloss", "matte", "glitter-color", "glitter-gold", "glitter-silver"],
  colorIds,
}));

// PLACEHOLDER PRODUCTS for the categories without vehicle models.
type Product = [slug: string, categoryId: string, he: string, en: string, price: number, isCustomMade: boolean, colorIds: string[], hasOptions: boolean];

const products: Product[] = [
  ["escooter-city", "e-scooters", "ערכת קווי עיר לקורקינט", "City lines e-scooter kit", 290 /* PLACEHOLDER */, false, ["blue", "red"], true],
  ["escooter-neon", "e-scooters", "ערכת ניאון לקורקינט", "Neon e-scooter kit", 320 /* PLACEHOLDER */, false, ["green", "yellow"], true],
  ["branding-van", "vehicle-branding", "ערכת מיתוג לרכב מסחרי", "Commercial van branding kit", 2400 /* PLACEHOLDER */, true, ["blue", "orange"], true],
  ["branding-fleet", "vehicle-branding", "ערכת מיתוג לצי רכבים", "Fleet branding kit", 5200 /* PLACEHOLDER */, true, ["red", "green"], true],
  ["mat-teak", "boat-mats", "שטיח סיפון דמוי טיק", "Teak-look deck mat", 1450 /* PLACEHOLDER */, true, ["orange", "yellow"], false],
  ["mat-swim", "boat-mats", "שטיח למשטח הרחצה", "Swim platform mat", 890 /* PLACEHOLDER */, true, ["blue", "green"], false],
  ["tool-set", "accessories", "ערכת כלים להתקנה", "Fitting tool set", 120 /* PLACEHOLDER */, false, ["yellow"], false],
  ["decal-cleaner", "accessories", "תרסיס ניקוי למדבקות", "Decal cleaning spray", 60 /* PLACEHOLDER */, false, ["blue"], false],
  ["jetski-wave", "jet-skis", "ערכת גל לאופנוע ים", "Wave jet ski kit", 990 /* PLACEHOLDER */, false, ["blue", "yellow"], true],
  ["jetski-foam", "jet-skis", "ערכת קצף לאופנוע ים", "Foam jet ski kit", 1090 /* PLACEHOLDER */, false, ["green", "red"], true],
];

const productKits = products.map(([slug, categoryId, he, en, price, isCustomMade, colorIds, hasOptions]) => ({
  id: slug,
  slug,
  categoryId,
  name: { he, en },
  description: { he: `${he}. טקסט זמני לתיאור המוצר.`, en: `${en}. Placeholder product description.` },
  seoTitle: { he: `${he} | AKRISH`, en: `${en} | AKRISH` },
  seoDescription: { he: `${he}. פרטים, צבעים ומחיר.`, en: `${en}. Details, colours and price.` },
  price,
  isCustomMade,
  materialIds: hasOptions ? ["white", "chrome", "holographic"] : [],
  finishIds: hasOptions ? ["gloss", "matte"] : [],
  colorIds,
}));

export const kits: Kit[] = [...vehicleKits, ...productKits].map((kit, index) => ({
  ...kit,
  isFeatured: index < 8,
  createdAt: new Date(Date.UTC(2026, 0, 1 + index * 7)).toISOString().slice(0, 10), // PLACEHOLDER
}));
