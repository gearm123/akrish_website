/** The parts of the home page under the top picture, in their first order, as the admin names them. */
export const homeSectionNames = {
  why: "למה אנחנו",
  types: "קנייה לפי סוג כלי (ארבעה ריבועים)",
  finder: "חיפוש סט לפי יצרן, דגם ושנה",
  tiles: "הסט על הכלי ועיצוב אישי",
  featured: "סטים נבחרים",
  guides: "מדריכי התקנה",
  videos: "סרטוני טיקטוק",
  installBanner: "התקנת הסט (מופיע רק כשיש סרטון התקנה)",
  noModel: "לא מצאתם את הדגם שלכם",
} as const;
export type HomeSection = keyof typeof homeSectionNames;
export const homeSectionIds = Object.keys(homeSectionNames) as HomeSection[];
