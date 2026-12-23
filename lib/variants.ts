import type { Kit, KitVariant } from "./types";

/** The address of one colour and coverage: "?color=red&coverage=full", or "" for a kit sold one way only. */
export const variantQuery = (kit: Pick<Kit, "variants">, variant?: Pick<KitVariant, "color" | "coverage">) =>
  kit.variants.length > 1 && variant
    ? `?${new URLSearchParams({ color: variant.color, ...(variant.coverage ? { coverage: variant.coverage } : {}) })}`
    : "";

/** Whether a one- or two-colour id ("black-red") has this colour in it. */
export const hasColor = (id: string, color: string) => id.split("-").includes(color);

/**
 * The id on sale for the colour asked for. A link or a cart from before the two-colour
 * versions names one colour ("red"): it means the version with that accent.
 */
export function resolveColor(variants: Pick<KitVariant, "color">[], color?: string) {
  if (color === undefined || variants.some((v) => v.color === color)) return color;
  return variants.find((v) => v.color.endsWith(`-${color}`))?.color ?? color;
}

/** Exactly the colour and coverage of a cart line, or nothing. */
export const matchVariant = <T extends Pick<KitVariant, "color" | "coverage">>(variants: T[], color?: string, coverage?: string): T | undefined => {
  const id = resolveColor(variants, color);
  return variants.find((v) => v.color === id && v.coverage === coverage);
};

/** The variant asked for: that colour with that coverage, else that colour, else the default. */
export function findVariant<T extends Pick<KitVariant, "color" | "coverage">>(variants: T[], color?: string, coverage?: string): T | undefined {
  const ofColor = variants.filter((v) => v.color === (resolveColor(variants, color) ?? variants[0]?.color));
  const pool = ofColor.length ? ofColor : variants.filter((v) => v.color === variants[0]?.color);
  return pool.find((v) => v.coverage === coverage) ?? pool[0];
}
