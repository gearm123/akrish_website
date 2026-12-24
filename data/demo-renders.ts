/** The demo pictures of scripts/demo-kits/, by design code. */
const x3 = { credit: "Photo: Calreyn88, CC BY-SA 4.0, edited", tinted: true };

/** `credit` where the photo's licence asks for one; `tinted` where wheels or cage are coloured too. */
export const demoRenders: Record<string, { credit?: string; tinted?: boolean }> = {
  "SAMPLE-001": x3,
  "SAMPLE-002": x3,
  // Raptor: the photo is in the public domain.
  "SAMPLE-040": {},
  "SAMPLE-041": { credit: "Photo: Tsward318, CC BY-SA 4.0, edited" },
  "SAMPLE-042": { credit: "Photo: Cjp24, CC BY-SA 4.0, edited" },
};
