/** The demo pictures of scripts/demo-kits/, by design code. */
/** Left, top, right and bottom of the vehicle in its 1600x1200 picture. */
export type Frame = [number, number, number, number];

const x3 = { credit: "Photo: Calreyn88, CC BY-SA 4.0, edited", tinted: true, frame: [99, 24, 1502, 1195] as Frame };

/**
 * `credit` where the photo's licence asks for one (given on /photo-credits); `tinted` where wheels or cage are coloured too.
 * `doorsAddOn` where the doors are plain until that product is added: a second picture has them drawn.
 * `frame` is where the vehicle is, so the product page can size its picture box around it.
 */
export const demoRenders: Record<string, { credit?: string; tinted?: boolean; doorsAddOn?: number; frame: Frame }> = {
  "SAMPLE-001": x3,
  "SAMPLE-002": x3,
  // Raptor: the photo is in the public domain.
  "SAMPLE-040": { frame: [99, 76, 1501, 1144] },
  "SAMPLE-041": { credit: "Photo: Tsward318, CC BY-SA 4.0, edited", doorsAddOn: 16, frame: [100, 81, 1501, 1133] },
  "SAMPLE-042": { credit: "Photo: Cjp24, CC BY-SA 4.0, edited", frame: [99, 355, 1500, 883] },
  // RZR XP Turbo: the photo is CC0.
  "SAMPLE-043": { frame: [225, 31, 1374, 1199] },
  "SAMPLE-044": { credit: "Photo: Alexandre Prevot, CC BY-SA 4.0, edited", frame: [99, 34, 1500, 1187] },
  // YZ450F: the photo is in the public domain.
  "SAMPLE-045": { frame: [146, 28, 1454, 1183] },
  "SAMPLE-046": { credit: "Photo: Rich Niewiroski Jr., CC BY 2.5, edited", frame: [164, 28, 1436, 1188] },
  "SAMPLE-047": { credit: "Photo: DestinationFearFan, CC BY-SA 4.0, edited", frame: [191, 29, 1409, 1192] },
  "SAMPLE-048": { credit: "Photo: Ehzeta, CC BY-SA 4.0, edited", frame: [99, 218, 1501, 1007] },
};

/** The picture of a design with these products added to it. */
export function pictureWith(designCode: string, image: string, added: (number | undefined)[]) {
  const addOn = demoRenders[designCode]?.doorsAddOn;
  return addOn && added.includes(addOn) ? image.replace(/_full\.webp$/, "_doors_full.webp") : image;
}

/**
 * A box in which the vehicle takes 90% of the width, with the same margin on all four sides:
 * the box's width over height, and where the whole picture lies in it, in percent.
 */
export function framed([left, top, right, bottom]: Frame) {
  const width = (right - left) / 0.9;
  const margin = width * 0.05;
  const height = bottom - top + 2 * margin;
  return {
    aspect: width / height,
    picture: {
      left: `${((margin - left) / width) * 100}%`,
      top: `${((margin - top) / height) * 100}%`,
      width: `${(1600 / width) * 100}%`,
      height: `${(1200 / height) * 100}%`,
    },
  };
}
