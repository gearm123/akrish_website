/**
 * Draws the 1200x630 sharing cards into public/images/og, one per page type and language.
 * Run `npm run og-images` after changing a heading, then commit the pictures.
 * The fonts (Heebo, as on the site) are fetched once into media-source/fonts.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const fontFile = join("media-source", "fonts", "Heebo.ttf");
const out = join("public", "images", "og");

if (!existsSync(fontFile)) {
  const response = await fetch("https://github.com/google/fonts/raw/main/ofl/heebo/Heebo%5Bwght%5D.ttf");
  if (!response.ok) throw new Error(`Could not fetch Heebo: ${response.status}`);
  await mkdir(join("media-source", "fonts"), { recursive: true });
  await writeFile(fontFile, Buffer.from(await response.arrayBuffer()));
}
await mkdir(out, { recursive: true });

const yellow = /--color-brand:\s*(#[0-9a-f]{6})/i.exec(await readFile(join("app", "globals.css"), "utf8"))[1];
// The default cards carry the customer's logo in place of the name in type.
const withLogo = ["home", "page"];
const logoImage = await sharp(join("public", "images", "brand", "akrish-logo-full.png")).resize({ height: 230 }).toBuffer({ resolveWithObject: true });

/** [Hebrew, English] headline per card. */
const cards = {
  home: ["מדבקות לרכבי שטח, טרקטורונים ואופנועים", "Decals for off-road vehicles, ATVs and motorcycles"],
  "category-off-road": ["מדבקות לרכבי שטח", "Off-road vehicle decals"],
  "category-atv": ["מדבקות לטרקטורון", "ATV decals"],
  "category-electric-atvs": ["מדבקות לטרקטורון חשמלי", "Electric ATV decals"],
  "category-motorcycles": ["מדבקות לאופנוע", "Motorcycle decals"],
  "category-jet-skis": ["מדבקות לאופנוע ים", "Jet ski decals"],
  "category-scooters": ["מדבקות לקטנוע", "Scooter decals"],
  "category-e-scooters": ["מדבקות לקורקינט חשמלי", "Electric scooter decals"],
  "category-vehicle-branding": ["מדבקות למיתוג רכבים", "Vehicle branding decals"],
  "category-kids": ["מדבקות לכלים של ילדים", "Decals for kids' ride-ons"],
  "category-boat-mats": ["שטיחים לסירות ויאכטות", "Boat and yacht mats"],
  "category-accessories": ["אביזרים ומוצרים נלווים", "Accessories and extras"],
  brand: ["מדבקות לפי יצרן ודגם", "Decals by brand and model"],
  model: ["סט מדבקות לפי דגם", "A decal set for your model"],
  kit: ["סט מדבקות בהתאמה אישית", "A custom decal set"],
  page: ["מדבקות וסטים גרפיים", "Decals and graphic sets"],
};

/** Pango lays the text out, so Hebrew reads in the right order. */
const text = (value, { color, size, weight, rtl }) =>
  sharp({
    text: {
      // A right-to-left mark sets the direction of the whole line.
      text: `<span foreground="${color}" weight="${weight}">${rtl ? "\u200F" : ""}${value.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</span>`,
      font: `Heebo ${size}`,
      fontfile: fontFile,
      rgba: true,
      dpi: 72,
      width: 1040,
      spacing: 6,
      // For right-to-left text Pango's "left" is the reading start, on the right.
      align: "left",
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });

// The site's dark background, track lines and yellow accent.
const background = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs><pattern id="track" width="160" height="64" patternUnits="userSpaceOnUse">
    <path d="M0 12h52l16 14h44l14-14h34M0 44h20l14-12h50l18 16h36l12-4h10M0 58h70l8-6h40l10 6h32" fill="none" stroke="#fff" stroke-opacity=".07"/>
  </pattern></defs>
  <rect width="1200" height="630" fill="#08070d"/>
  <rect width="1200" height="630" fill="url(#track)"/>
  <rect y="606" width="1200" height="24" fill="${yellow}"/>
</svg>`);

for (const [name, titles] of Object.entries(cards)) {
  for (const [i, lang] of ["he", "en"].entries()) {
    const rtl = lang === "he";
    const full = withLogo.includes(name);
    const logo = full ? logoImage : await text("AKRISH", { color: yellow, size: 52, weight: 900, rtl: false });
    const title = await text(titles[i], { color: "#ffffff", size: full ? 68 : 88, weight: 900, rtl });
    const line = await text(rtl ? "עיצוב, הדפסה והתקנה בישראל" : "Designed, printed and installed in Israel", { color: "#bdbdc2", size: 34, weight: 400, rtl });
    // Everything hangs from the reading edge: right in Hebrew, left in English.
    const at = (image, top) => ({ input: image.data, top, left: rtl ? 1120 - image.info.width : 80 });
    await sharp(background)
      .composite([at(logo, full ? 40 : 70), at(title, Math.round((full ? 410 : 330) - title.info.height / 2)), at(line, full ? 535 : 510)])
      .png({ palette: true })
      .toFile(join(out, `${name}-${lang}.png`));
  }
}
console.log(`${Object.keys(cards).length * 2} cards in ${out}`);
