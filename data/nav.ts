import type { Localized } from "@/lib/types";

/** Main menu items. Each gathers one or more categories; category URLs do not change. */
export const navGroups: { id: string; name: Localized; categoryIds: string[] }[] = [
  { id: "dirt", name: { he: "שטח וטרקטורונים", en: "Off-road & ATV" }, categoryIds: ["off-road", "atv", "electric-atvs", "kids"] },
  { id: "two-wheels", name: { he: "דו-גלגלי", en: "Two-wheelers" }, categoryIds: ["motorcycles", "scooters", "e-scooters"] },
  { id: "branding", name: { he: "מיתוג רכבים", en: "Vehicle branding" }, categoryIds: ["vehicle-branding"] },
  { id: "sea", name: { he: "ים", en: "Sea" }, categoryIds: ["jet-skis", "boat-mats"] },
  { id: "accessories", name: { he: "אביזרים", en: "Accessories" }, categoryIds: ["accessories"] },
];

/** The footer lists the same groups, sea before branding. A group's name links to its first category. */
export const footerGroups = ["dirt", "two-wheels", "sea", "branding", "accessories"].map((id) => navGroups.find((g) => g.id === id)!);
