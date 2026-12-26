/** Choosing and framing the demo pictures of data/demo-renders.ts. */
type Frame = [number, number, number, number];

/** The picture of a design with these products added to it. `doorsAddOn`: the one that draws its doors. */
export function pictureWith(doorsAddOn: number | undefined, image: string, added: (number | undefined)[]) {
  return doorsAddOn && added.includes(doorsAddOn) ? image.replace(/_full\.webp$/, "_doors_full.webp") : image;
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
