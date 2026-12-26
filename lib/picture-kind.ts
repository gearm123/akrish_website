/** What a picture's address says about it. Safe in the browser, unlike lib/pictures.ts. */

export const drawing = (name: string) => `/images/drawings/${name}.svg`;

/** A drawing is shown whole on its light ground; a photo fills its box. */
export const isDrawing = (src: string) => src.startsWith("/images/drawings/");
export const isPhoto = (src: string) => /^\/images\/(vehicles|parts|temp)\//.test(src);

const vehicles: Record<string, string> = {
  "off-road": "off-road",
  atv: "atv",
  "electric-atvs": "atv",
  kids: "atv",
  motorcycles: "motorcycle",
  scooters: "scooter",
  "e-scooters": "e-scooter",
  "jet-skis": "jet-ski",
  "vehicle-branding": "van",
  "boat-mats": "boat",
  accessories: "sticker-set",
};
/** The drawing of a vehicle type. */
export const vehicleDrawing = (categoryId: string) => drawing(vehicles[categoryId] ?? "sticker-set");
