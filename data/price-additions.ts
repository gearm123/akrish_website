/**
 * SAMPLE PRICES, not the business's. What a material or a finish adds to one unit's
 * base price, in ILS. Replace with the real figures, or let the CRM quote them.
 * The default choices (white, gloss) add nothing, so card prices stay true.
 */
export const materialAdditions: Record<string, number> = { white: 0, chrome: 150, holographic: 200 };
export const finishAdditions: Record<string, number> = { gloss: 0, matte: 50, "glitter-color": 120, "glitter-gold": 120, "glitter-silver": 120 };
