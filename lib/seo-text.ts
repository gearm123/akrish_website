/** Lengths of page titles and meta descriptions, checked by scripts/seo-check.mjs. */

/** "name | AKRISH", without the brand when that would pass 60 characters. */
export const pageTitle = (name: string) => (`${name} | AKRISH`.length <= 60 ? `${name} | AKRISH` : name);

/** Adds the sentences that still fit, in order, up to 155 characters. */
export const fitDescription = (base: string, ...extras: string[]) =>
  extras.reduce((text, extra) => (`${text} ${extra}`.length <= 155 ? `${text} ${extra}` : text), base);
