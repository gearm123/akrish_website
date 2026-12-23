import type { Kit, KitVariant } from "./types";

/** The address of one colour and coverage: "?color=red&coverage=full", or "" for a kit sold one way only. */
export const variantQuery = (kit: Pick<Kit, "variants">, variant?: Pick<KitVariant, "color" | "coverage">) =>
  kit.variants.length > 1 && variant
    ? `?${new URLSearchParams({ color: variant.color, ...(variant.coverage ? { coverage: variant.coverage } : {}) })}`
    : "";

/** The variant asked for: that colour with that coverage, else that colour, else the default. */
export function findVariant<T extends Pick<KitVariant, "color" | "coverage">>(variants: T[], color?: string, coverage?: string): T | undefined {
  const ofColor = variants.filter((v) => v.color === (color ?? variants[0]?.color));
  const pool = ofColor.length ? ofColor : variants.filter((v) => v.color === variants[0]?.color);
  return pool.find((v) => v.coverage === coverage) ?? pool[0];
}
