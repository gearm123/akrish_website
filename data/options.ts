import type { Finish, KitColor, Material } from "@/lib/types";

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
];
