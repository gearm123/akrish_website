/**
 * The line drawings shown where there is no usable photo: one per vehicle type, and one per
 * part that no photo shows. Written to public/images/drawings.
 *
 *   npm run drawings
 */
import { mkdirSync, writeFileSync } from "node:fs";

const output = new URL("../public/images/drawings/", import.meta.url);
mkdirSync(output, { recursive: true });

const wheel = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#d4d4d8"/><circle cx="${x}" cy="${y}" r="${r * 0.48}" fill="#fff"/><circle cx="${x}" cy="${y}" r="${r * 0.12}" fill="#27272a"/>`;
const path = (d, fill = "none") => `<path d="${d}" fill="${fill}"/>`;
const body = (d) => path(d, "#fff");
/** The area a decal goes on. */
const decal = (d) => `<path d="${d}" fill="#27272a" stroke="none"/>`;
const rect = (x, y, w, h, r = 8, fill = "#fff") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;

const drawings = {
  "off-road":
    path("M118 182 150 92h112l52 66M200 92v76M150 92l-12 -6") +
    body("M62 212v-32l56-4 30-16h66l22 14 78 12 24 18v20h-30a42 42 0 0 0-78 0h-64a42 42 0 0 0-78 0z") +
    decal("M158 178h58l18 22h-84z") + wheel(115, 222, 36) + wheel(310, 222, 36),
  atv:
    path("M236 138l-18-34h-26M236 138l14-30") +
    body("M76 180q10-40 62-38l26 14h52l26-22q50-6 80 40l-4 10-30-6a50 50 0 0 0-68 40h-46a50 50 0 0 0-66-42z") +
    decal("M258 148q28-2 46 20l-40 2z") + rect(140, 138, 76, 18, 9, "#27272a") + wheel(120, 214, 40) + wheel(292, 214, 40),
  motorcycle:
    path("M108 216 170 180M292 216 252 128M236 112h34") +
    body("M118 160l50-8 30-28h46l30 28-20 50-30 20h-52l-24-30z") +
    decal("M208 146h46l-20 42h-44z") + path("M108 150l58 10") + wheel(104, 216, 44) + wheel(296, 216, 44),
  scooter:
    path("M258 92h34M274 92l20 122") +
    body("M92 196q0-52 60-52h46l18 48h40l14-70h24l14 90-24 8-20-2a40 40 0 0 0-74 6h-58a34 34 0 0 0-40-28z") +
    decal("M118 172q24-20 62-12l6 20h-62z") + rect(130, 128, 84, 18, 9, "#27272a") + wheel(125, 222, 30) + wheel(292, 222, 30),
  "e-scooter":
    path("M246 72h44M266 72l24 150M122 222h150") + rect(130, 212, 136, 16) + decal("M150 216h92v8h-92z") + wheel(108, 222, 30) + wheel(292, 222, 30),
  "jet-ski":
    body("M52 178l88-30 34-44h30l-6 30 40 26 98 6 20 16-30 36q-20 12-60 12H116q-42-6-64-52z") +
    decal("M112 184l116-8 96 8-40 18H146z") + path("M172 104l-18-6M40 248q20 12 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0"),
  van:
    body("M58 222V100h196l52 48 38 14v60h-32a34 34 0 0 0-66 0H160a34 34 0 0 0-66 0z") +
    path("M262 116v40h42z") + decal("M84 132h140v44H84z") + wheel(127, 224, 30) + wheel(279, 224, 30),
  boat:
    body("M48 168h306l-46 62H92z") + path("M128 168v-44h112l40 44M176 124v-38") + decal("M110 186h180l-14 18H124z") +
    path("M40 248q20 12 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0"),
  "fuel-tank":
    body("M84 204q-8-92 84-100h60q84 6 92 74l-10 36q-60 20-128 6z") + rect(184, 86, 36, 20, 6, "#d4d4d8") +
    decal("M112 170q30-34 92-30l68 20-20 22q-70-18-132 6z"),
  "exhaust-cover":
    body("M92 190q0-62 60-74l110-18q50 0 50 40v44q-6 34-50 36l-116 6q-54-2-54-34z") + decal("M130 154l140-26 16 34-146 20z") +
    path("M312 150h34M312 176h34"),
  exhaust:
    path("M52 226q40 0 66-24l30-20") + body("M136 162l148-78q34-6 48 22t-10 46l-146 78q-30 6-42-18t2-50z") +
    decal("M186 162l78-42 24 46-78 42z") + path("M320 84l26-14M334 110l26-14"),
  "inner-fender":
    body("M70 226q8-146 130-150t132 150h-52q-4-86-78-88t-80 88z") + decal("M106 168q24-52 92-56v28q-50 4-70 44z") + wheel(200, 228, 46),
  "sticker-set":
    rect(78, 54, 244, 192, 12) + decal("M100 80h110l-30 34h-80z") + decal("M232 80h68v68h-40z") + path("M100 140h106l20 24-20 24H100z") +
    decal("M100 204h60v22h-60z") + `<circle cx="282" cy="198" r="28"/>` + path("M178 204h50v22h-50z"),
  "race-plates":
    body("M46 90h144l16 26-22 100H68L46 116z") + body("M216 90h144v26l-22 100H222l-22-100z") +
    decal("M78 128h88v60H88z") + decal("M240 128h88l-10 60h-78z"),
  mats:
    body("M64 92q62-26 118 4v126q-60-18-118 6z") + body("M218 96q56-30 118-4v136q-58-24-118-6z") +
    path("M86 118l74 6M86 142l74 6M86 166l74 6M86 190l74 6M240 124l74-6M240 148l74-6M240 172l74-6M240 196l74-6"),
  cooler:
    rect(92, 124, 216, 118, 14) + rect(80, 92, 240, 40, 12, "#d4d4d8") + path("M152 92V70h96v22") + decal("M124 158h152v46H124z") + path("M124 224h152"),
  "number-plates":
    rect(56, 84, 288, 60, 10) + rect(56, 164, 288, 60, 10) +
    decal("M82 100h22v28H82zM116 100h22v28h-22zM166 100h22v28h-22zM200 100h22v28h-22zM234 100h22v28h-22zM296 100h22v28h-22z") +
    decal("M82 180h22v28H82zM132 180h22v28h-22zM166 180h22v28h-22zM216 180h22v28h-22zM262 180h22v28h-22zM296 180h22v28h-22z"),
  "hull-decals":
    body("M40 146q120-42 208-22l112 26-28 62q-20 18-66 18H118q-58-12-78-84z") + decal("M76 160l120-16 126 14-36 22-86-6-74 22z") +
    decal("M120 206h90l40-10-20 22h-96z") + path("M40 252q20 12 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0"),
  trolley:
    path("M80 70h34l40 136h170M146 180h180") + body("M150 92h162v88H175z") + decal("M186 116h96v38h-90z") + wheel(178, 230, 22) + wheel(298, 230, 22),
};

for (const [name, shapes] of Object.entries(drawings)) {
  writeFileSync(
    new URL(`${name}.svg`, output),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300"><rect width="400" height="300" fill="#f4f4f5"/><g stroke="#27272a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none">${shapes}</g></svg>\n`,
  );
}
console.log(`${Object.keys(drawings).length} drawings`);
