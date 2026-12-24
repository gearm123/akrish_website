/** Lengths of page titles and meta descriptions, checked by scripts/seo-check.mjs. */

/** "name | AKRISH", without the brand when that would pass 60 characters. */
export const pageTitle = (name: string) => (`${name} | AKRISH`.length <= 60 ? `${name} | AKRISH` : name);

/** Adds the sentences that still fit, in order, up to 155 characters. */
export const fitDescription = (base: string, ...extras: string[]) =>
  extras.reduce((text, extra) => (`${text} ${extra}`.length <= 155 ? `${text} ${extra}` : text), base);

/** The sentences that may fill a brand or model description. The first is the supply time, not promised where all is quoted. */
export const descriptionExtras = (t: { listing: { descriptionExtras: string[] } }, kits: { price?: number }[]) =>
  t.listing.descriptionExtras.slice(kits.some((kit) => kit.price !== undefined) ? 0 : 1);
