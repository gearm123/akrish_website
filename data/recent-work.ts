/**
 * "Recent work" on the home page. Entry n shows media-source/home/work-n (see
 * scripts/home-media.mjs) and a placeholder until that photo exists. `model` is a
 * slug from data/vehicles.ts; without one the card links to the category.
 */
export const recentWork: { n: number; vehicle: string; category: string; model?: string }[] = [
  { n: 1, vehicle: "Polaris RZR 1000", category: "off-road", model: "rzr-1000-xp-turbo" },
  { n: 2, vehicle: "Can-Am Maverick 1000", category: "off-road", model: "maverick-1000" },
  { n: 3, vehicle: "Yamaha FX", category: "jet-skis", model: "fx" },
  { n: 4, vehicle: "Sherco", category: "motorcycles" },
  { n: 5, vehicle: "Can-Am Renegade 1000", category: "atv" },
  { n: 6, vehicle: "Can-Am Traxter", category: "off-road", model: "traxter" },
  { n: 7, vehicle: "Honda CB650R", category: "motorcycles" },
  { n: 8, vehicle: "Yamaha Tracer", category: "motorcycles", model: "tracer" },
];
