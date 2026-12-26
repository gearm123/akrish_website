import type { KitColor } from "./types";

/** Every "<body>-<accent>", as in "black-red", shown in its body colour. */
export const twoTone = (bodies: KitColor[], accents: KitColor[]): KitColor[] =>
  bodies.flatMap((body) =>
    accents
      .filter((accent) => accent.id !== body.id)
      .map((accent) => ({ id: `${body.id}-${accent.id}`, name: { he: `${body.name.he}-${accent.name.he}`, en: `${body.name.en}-${accent.name.en}` }, hex: body.hex })),
  );
