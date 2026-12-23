import type { Finish, KitColor, KitStyle, Localized, Material } from "@/lib/types";

export const materials: Material[] = [
  { id: "white", name: { he: "לבן", en: "White" } },
  { id: "chrome", name: { he: "כרום", en: "Chrome" } },
  { id: "holographic", name: { he: "הולוגרמה", en: "Holographic" } },
];

export const finishes: Finish[] = [
  { id: "gloss", name: { he: "מבריק", en: "Gloss" } },
  { id: "matte", name: { he: "מאט", en: "Matte" } },
  { id: "glitter-color", name: { he: "נצנצים צבעוני", en: "Colour glitter" } },
  { id: "glitter-gold", name: { he: "נצנצים זהב", en: "Gold glitter" } },
  { id: "glitter-silver", name: { he: "נצנצים כסף", en: "Silver glitter" } },
];

export const colors: KitColor[] = [
  { id: "red", name: { he: "אדום", en: "Red" }, hex: "#d7261e" },
  { id: "blue", name: { he: "כחול", en: "Blue" }, hex: "#1e6fd9" },
  { id: "green", name: { he: "ירוק", en: "Green" }, hex: "#2f9e44" },
  { id: "orange", name: { he: "כתום", en: "Orange" }, hex: "#f26a1b" },
  { id: "yellow", name: { he: "צהוב", en: "Yellow" }, hex: "#f2c200" },
  { id: "black", name: { he: "שחור", en: "Black" }, hex: "#161616" },
  { id: "white", name: { he: "לבן", en: "White" }, hex: "#f4f4f4" },
  { id: "gray", name: { he: "אפור", en: "Gray" }, hex: "#8a8a8a" },
  { id: "pink", name: { he: "ורוד", en: "Pink" }, hex: "#e8508f" },
  { id: "purple", name: { he: "סגול", en: "Purple" }, hex: "#7b3fb5" },
];

/** The colours a two-colour version can be made of: the body colour may also be sand. */
const tones: KitColor[] = [...colors, { id: "sand", name: { he: "חול", en: "Sand" }, hex: "#b89a6a" }];

/** Every "<body>-<accent>", as in "black-red", shown in its body colour. */
export const twoToneColors: KitColor[] = tones.flatMap((body) =>
  colors
    .filter((accent) => accent.id !== body.id)
    .map((accent) => ({ id: `${body.id}-${accent.id}`, name: { he: `${body.name.he}-${accent.name.he}`, en: `${body.name.en}-${accent.name.en}` }, hex: body.hex })),
);

export const styles: { id: KitStyle; name: Localized }[] = [
  { id: "regular", name: { he: "רגיל", en: "Regular" } },
  { id: "oem", name: { he: "תואם מקור", en: "OEM style" } },
  { id: "carbon", name: { he: "קרבון", en: "Carbon" } },
  { id: "special", name: { he: "מיוחדים", en: "Specials" } },
  { id: "partial", name: { he: "סט חלקי", en: "Partial set" } },
];
