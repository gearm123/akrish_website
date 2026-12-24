import type { Category, Localized } from "@/lib/types";
import { categoryContent } from "./seo-content";

const text = (he: string, en: string): Localized => ({ he, en });

/** The main categories keep their meta description beside their page text. */
const fromContent = (slug: string) => text(categoryContent[slug].he.description, categoryContent[slug].en.description);

type Seed = { slug: string; name: Localized; heading: Localized; description: Localized; seoDescription: Localized; kind?: Localized; seoTitle?: Localized };

const make = ({ slug, name, heading, description, seoDescription, kind, seoTitle }: Seed): Category => ({
  id: slug,
  slug,
  name,
  heading,
  kind,
  description,
  seoTitle: seoTitle ?? text(`${heading.he} | סט לפי דגם | AKRISH`, `${heading.en} and sets | AKRISH`),
  seoDescription,
});

export const categories: Category[] = [
  make({
    slug: "off-road",
    name: text("רכבי שטח", "Off-road vehicles"),
    heading: text("מדבקות לרכבי שטח", "Off-road vehicle decals"),
    kind: text("לרכבי שטח", "off-road"),
    description: text("מדבקות וסטים גרפיים לרכבי שטח, לפי יצרן, דגם ושנה.", "Decals and graphic sets for off-road vehicles, by brand, model and year."),
    seoDescription: fromContent("off-road"),
  }),
  make({
    slug: "atv",
    name: text("טרקטורונים", "ATVs"),
    heading: text("מדבקות לטרקטורון", "ATV decals"),
    kind: text("לטרקטורון", "ATV"),
    description: text("סט מדבקות לטרקטורון לפי יצרן, דגם ושנה.", "A decal set for your ATV, by brand, model and year."),
    seoDescription: fromContent("atv"),
  }),
  make({
    slug: "electric-atvs",
    name: text("טרקטורונים חשמליים", "Electric ATVs"),
    heading: text("מדבקות לטרקטורון חשמלי", "Electric ATV decals"),
    kind: text("לטרקטורון חשמלי", "electric ATV"),
    description: text("סט מדבקות לטרקטורון חשמלי, לפי יצרן ודגם.", "A decal set for your electric ATV, by brand and model."),
    seoDescription: fromContent("electric-atvs"),
  }),
  make({
    slug: "motorcycles",
    name: text("אופנועים", "Motorcycles"),
    heading: text("מדבקות לאופנוע", "Motorcycle decals"),
    kind: text("לאופנוע", "motorcycle"),
    description: text("מדבקות וסטים שמשנים את מראה האופנוע בלי לצבוע.", "Decals and sets that give your motorcycle a new look without paint."),
    seoDescription: fromContent("motorcycles"),
  }),
  make({
    slug: "scooters",
    name: text("קטנועים", "Scooters"),
    heading: text("מדבקות לקטנוע", "Scooter decals"),
    kind: text("לקטנוע", "scooter"),
    seoTitle: text("מדבקות לקטנוע | AKRISH", "Scooter decals | AKRISH"),
    description: text("מדבקות וסטים גרפיים לקטנוע, לפי יצרן ודגם.", "Decals and graphic sets for scooters, by brand and model."),
    seoDescription: text(
      "מדבקות לקטנוע של ימאהה, הונדה ווספה: סט מדבקות לפי דגם, בלבן, כרום או הולוגרמה, עם שינוי צבעים, שם או לוגו. שלחו לנו את הדגם ותמונות, ונחזור עם הצעת מחיר.",
      "Scooter decals for Yamaha, Honda and Vespa: a decal set by model in white, chrome or hologram, with colour and logo changes. Send photos for a quote.",
    ),
  }),
  make({
    slug: "e-scooters",
    name: text("קורקינטים", "E-scooters"),
    heading: text("מדבקות לקורקינט חשמלי", "Electric scooter decals"),
    seoTitle: text("מדבקות לקורקינט חשמלי | AKRISH", "Electric scooter decals | AKRISH"),
    description: text("מדבקות וסטים לקורקינט חשמלי בעיצוב אישי.", "Decals and sets for electric scooters, in your own style."),
    seoDescription: text(
      "מדבקות לקורקינט חשמלי בעיצוב אישי: סט מדבקות עם שינוי צבעים, שם או לוגו, בלבן, כרום או הולוגרמה, בגימור מבריק או מאט. משלוח או איסוף.",
      "Electric scooter decals in your own style: a decal set with colour changes, a name or logo, in white, chrome or hologram, gloss or matte.",
    ),
  }),
  make({
    slug: "vehicle-branding",
    name: text("מיתוג רכבים", "Vehicle branding"),
    heading: text("מדבקות למיתוג רכבים", "Vehicle branding decals"),
    seoTitle: text("מדבקות למיתוג רכבים | AKRISH", "Vehicle branding decals | AKRISH"),
    description: text("מדבקות למיתוג רכבים לעסקים, מרכב בודד ועד צי.", "Decals for business vehicles, from one car to a fleet."),
    seoDescription: text(
      "מדבקות למיתוג רכבים לעסקים, מרכב מסחרי בודד ועד צי שלם: עיצוב עם הלוגו והצבעים של העסק, הדפסה והתקנה בישראל. שלחו פרטים בוואטסאפ.",
      "Vehicle branding decals for businesses, from one van to a whole fleet: designed with your logo and colours, printed and installed in Israel.",
    ),
  }),
  make({
    slug: "jet-skis",
    name: text("אופנועי ים", "Jet skis"),
    heading: text("מדבקות לאופנוע ים", "Jet ski decals"),
    kind: text("לאופנוע ים", "jet ski"),
    description: text("מדבקות וסטים לאופנוע ים בעיצוב אישי.", "Decals and sets for jet skis, in your own style."),
    seoDescription: fromContent("jet-skis"),
  }),
  make({
    slug: "kids",
    name: text("קיטים לילדים", "Kids kits"),
    heading: text("מדבקות לכלים של ילדים", "Decals for kids' ride-ons"),
    seoTitle: text("מדבקות לכלים של ילדים | AKRISH", "Decals for kids' ride-ons | AKRISH"),
    description: text("מדבקות וסטים גרפיים לכלים של ילדים.", "Decals and graphic sets for children's ride-ons."),
    seoDescription: text(
      "מדבקות לכלים של ילדים: טרקטורון, אופנוע שטח או קארט, עם שם או מספר ובצבעים שבוחרים. סט מדבקות בלבן, כרום או הולוגרמה, בעיצוב אישי.",
      "Decals for kids' ride-ons: an ATV, dirt bike or go-kart, with a name or number in the colours you pick. White, chrome or hologram decal sets.",
    ),
  }),
  make({
    slug: "boat-mats",
    name: text("שטיחים לסירות ויאכטות", "Boat and yacht mats"),
    heading: text("שטיחים לסירות ויאכטות", "Boat and yacht mats"),
    seoTitle: text("שטיחים לסירות ויאכטות | AKRISH", "Boat and yacht mats | AKRISH"),
    description: text("שטיחי סיפון לסירות ויאכטות, בהזמנה לפי מידה.", "Deck mats for boats and yachts, made to order by size."),
    seoDescription: text(
      "שטיחים לסירות, יאכטות ואופנועי ים: שטיחי סיפון ומשטחי רחצה בהזמנה לפי מידה מ-AKRISH. שלחו לנו את המידות ותמונות, ונחזור עם פרטים ומחיר.",
      "Mats for boats, yachts and jet skis: deck and swim platform mats made to order by size from AKRISH. Send sizes and photos for details and a price.",
    ),
  }),
  make({
    slug: "accessories",
    name: text("אביזרים ושונות", "Accessories and more"),
    heading: text("אביזרים ומוצרים נלווים", "Accessories and extras"),
    seoTitle: text("אביזרים ומוצרים נלווים | AKRISH", "Accessories and extras | AKRISH"),
    description: text("אביזרים לכלי ומוצרים להתקנה ולניקוי של מדבקות.", "Vehicle accessories and products for fitting and cleaning decals."),
    seoDescription: text(
      "אביזרים מ-AKRISH: גג ל-Maverick X3, ערכת צידנית ל-Sea-Doo, ערכת עגלה וכלים להתקנה ולניקוי של מדבקות. לפרטים ולמחיר דברו איתנו.",
      "Accessories from AKRISH: a Maverick X3 roof, a Sea-Doo cooler kit, a trolley kit and tools to fit and clean decals. Contact us for details and price.",
    ),
  }),
];
