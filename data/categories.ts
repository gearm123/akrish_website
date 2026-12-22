import type { Category } from "@/lib/types";

const make = (slug: string, he: string, en: string, heText: string, enText: string): Category => ({
  id: slug,
  slug,
  name: { he, en },
  description: { he: heText, en: enText },
  seoTitle: { he: `ערכות גרפיקה: ${he} | AKRISH`, en: `${en} graphic kits | AKRISH` },
  seoDescription: { he: heText, en: enText },
});

export const categories: Category[] = [
  make("off-road", "רכבי שטח", "Off-road vehicles", "ערכות גרפיקה לרכבי שטח, בהתאמה לפי יצרן, דגם ושנה.", "Graphic kits for off-road vehicles, matched by brand, model and year."),
  make("atv", "טרקטורונים", "ATVs", "ערכות מדבקות לטרקטורונים שנבנו לבוץ, לאבק ולשמש.", "Decal kits for ATVs, built for mud, dust and sun."),
  make("motorcycles", "אופנועים", "Motorcycles", "גרפיקה לאופנועים שמשנה את המראה ושומרת על הצבע המקורי.", "Motorcycle graphics that change the look and keep the original paint covered."),
  make("scooters", "קטנועים", "Scooters", "ערכות עיצוב לקטנועים, מהעיר ועד הכביש המהיר.", "Styling kits for scooters, from city streets to the highway."),
  make("e-scooters", "קורקינטים", "E-scooters", "מדבקות לקורקינטים חשמליים בעיצוב אישי.", "Custom-look decals for electric scooters."),
  make("vehicle-branding", "מיתוג רכבים", "Vehicle branding", "מיתוג רכבים לעסקים, מרכב בודד ועד צי שלם.", "Vehicle branding for businesses, from one car to a whole fleet."),
  make("boat-mats", "שטיחים לסירות ויאכטות", "Boat and yacht mats", "שטיחי סיפון לסירות ויאכטות בחיתוך לפי מידה.", "Deck mats for boats and yachts, cut to measure."),
  make("accessories", "אביזרים ושונות", "Accessories and more", "אביזרים משלימים להתקנה ולשמירה על הגרפיקה.", "Accessories for fitting and caring for your graphics."),
];
