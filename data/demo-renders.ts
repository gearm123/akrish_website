/** The demo pictures of scripts/demo-kits/, by design code. */
const x3 = { credit: "Photo: Calreyn88, CC BY-SA 4.0, edited", tinted: true };

/**
 * `credit` where the photo's licence asks for one; `tinted` where wheels or cage are coloured too.
 * `doorsAddOn` where the doors are plain until that product is added: a second picture has them drawn.
 */
export const demoRenders: Record<string, { credit?: string; tinted?: boolean; doorsAddOn?: number }> = {
  "SAMPLE-001": x3,
  "SAMPLE-002": x3,
  // Raptor: the photo is in the public domain.
  "SAMPLE-040": {},
  "SAMPLE-041": { credit: "Photo: Tsward318, CC BY-SA 4.0, edited", doorsAddOn: 16 },
  "SAMPLE-042": { credit: "Photo: Cjp24, CC BY-SA 4.0, edited" },
  // RZR XP Turbo: the photo is CC0.
  "SAMPLE-043": {},
  "SAMPLE-044": { credit: "Photo: Alexandre Prevot, CC BY-SA 4.0, edited" },
  // YZ450F: the photo is in the public domain.
  "SAMPLE-045": {},
  "SAMPLE-046": { credit: "Photo: Rich Niewiroski Jr., CC BY 2.5, edited" },
  "SAMPLE-047": { credit: "Photo: DestinationFearFan, CC BY-SA 4.0, edited" },
  "SAMPLE-048": { credit: "Photo: Ehzeta, CC BY-SA 4.0, edited" },
};

/** The picture of a design with these products added to it. */
export function pictureWith(designCode: string, image: string, added: (number | undefined)[]) {
  const addOn = demoRenders[designCode]?.doorsAddOn;
  return addOn && added.includes(addOn) ? image.replace(/_full\.webp$/, "_doors_full.webp") : image;
}
