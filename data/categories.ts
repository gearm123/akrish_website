import type { Category, Localized } from "@/lib/types";

const text = (he: string, en: string): Localized => ({ he, en });

type Seed = { slug: string; name: Localized; heading: Localized; description: Localized; kind?: Localized; seoTitle?: Localized };

const make = ({ slug, name, heading, description, kind, seoTitle }: Seed): Category => ({
  id: slug,
  slug,
  name,
  heading,
  kind,
  description,
  seoTitle: seoTitle ?? text(`${heading.he} | ערכות גרפיקה | AKRISH`, `${heading.en} and graphics kits | AKRISH`),
  seoDescription: description,
});

export const categories: Category[] = [
  make({
    slug: "off-road",
    name: text("רכבי שטח", "Off-road vehicles"),
    heading: text("מדבקות לרכבי שטח", "Off-road vehicle decals"),
    kind: text("לרכבי שטח", "off-road"),
    description: text("מדבקות וערכות גרפיקה לרכבי שטח, לפי יצרן, דגם ושנה.", "Decals and graphics kits for off-road vehicles, by brand, model and year."),
  }),
  make({
    slug: "atv",
    name: text("טרקטורונים", "ATVs"),
    heading: text("מדבקות לטרקטורונים", "ATV decals"),
    kind: text("לטרקטורונים", "ATV"),
    description: text("מדבקות וערכות גרפיקה לטרקטורונים, לפי יצרן, דגם ושנה.", "Decals and graphics kits for ATVs, by brand, model and year."),
  }),
  make({
    slug: "electric-atvs",
    name: text("טרקטורונים חשמליים", "Electric ATVs"),
    heading: text("מדבקות לטרקטורונים חשמליים", "Electric ATV decals"),
    kind: text("לטרקטורונים חשמליים", "electric ATV"),
    description: text("מדבקות וערכות גרפיקה לטרקטורונים חשמליים, לפי יצרן ודגם.", "Decals and graphics kits for electric ATVs, by brand and model."),
  }),
  make({
    slug: "motorcycles",
    name: text("אופנועים", "Motorcycles"),
    heading: text("מדבקות לאופנועים", "Motorcycle decals"),
    kind: text("לאופנועים", "motorcycle"),
    description: text("מדבקות וערכות גרפיקה לאופנועים, שמשנות את המראה בלי לצבוע.", "Decals and graphics kits that give your motorcycle a new look without paint."),
  }),
  make({
    slug: "scooters",
    name: text("קטנועים", "Scooters"),
    heading: text("מדבקות לקטנועים", "Scooter decals"),
    kind: text("לקטנועים", "scooter"),
    description: text("מדבקות וערכות גרפיקה לקטנועים, לפי יצרן ודגם.", "Decals and graphics kits for scooters, by brand and model."),
  }),
  make({
    slug: "e-scooters",
    name: text("קורקינטים", "E-scooters"),
    heading: text("מדבקות לקורקינטים חשמליים", "Electric scooter decals"),
    description: text("מדבקות וערכות גרפיקה לקורקינטים חשמליים בעיצוב אישי.", "Decals and graphics kits for electric scooters, in your own style."),
  }),
  make({
    slug: "vehicle-branding",
    name: text("מיתוג רכבים", "Vehicle branding"),
    heading: text("מדבקות למיתוג רכבים", "Vehicle branding decals"),
    description: text("מדבקות וערכות גרפיקה למיתוג רכבים לעסקים, מרכב בודד ועד צי.", "Decals and graphics kits for business vehicles, from one car to a fleet."),
  }),
  make({
    slug: "jet-skis",
    name: text("אופנועי ים", "Jet skis"),
    heading: text("מדבקות לאופנועי ים", "Jet ski decals"),
    kind: text("לאופנועי ים", "jet ski"),
    description: text("מדבקות וערכות גרפיקה לאופנועי ים בעיצוב אישי.", "Decals and graphics kits for jet skis, in your own style."),
  }),
  make({
    slug: "kids",
    name: text("קיטים לילדים", "Kids kits"),
    heading: text("קיטים לילדים", "Kids graphics kits"),
    seoTitle: text("קיטים לילדים | AKRISH", "Kids graphics kits | AKRISH"),
    description: text("מדבקות וערכות גרפיקה לכלים של ילדים.", "Decals and graphics kits for children's ride-ons."),
  }),
  make({
    slug: "boat-mats",
    name: text("שטיחים לסירות ויאכטות", "Boat and yacht mats"),
    heading: text("שטיחים לסירות ויאכטות", "Boat and yacht mats"),
    seoTitle: text("שטיחים לסירות ויאכטות | AKRISH", "Boat and yacht mats | AKRISH"),
    description: text("שטיחי סיפון לסירות ויאכטות, בהזמנה לפי מידה.", "Deck mats for boats and yachts, made to order by size."),
  }),
  make({
    slug: "accessories",
    name: text("אביזרים ושונות", "Accessories and more"),
    heading: text("אביזרים למדבקות וערכות גרפיקה", "Accessories for decals and graphics kits"),
    seoTitle: text("אביזרים למדבקות וערכות גרפיקה | AKRISH", "Accessories for decals and graphics kits | AKRISH"),
    description: text("אביזרים להתקנה ולניקוי של מדבקות וערכות גרפיקה.", "Accessories for fitting and cleaning decals and graphics kits."),
  }),
];
