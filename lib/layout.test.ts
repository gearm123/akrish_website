import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { expect, test } from "vitest";
import { demoRenders } from "@/data/demo-renders";
import { framed } from "./demo-pictures";
import { keep } from "./keep";

const html = (text: string) => renderToStaticMarkup(createElement("h1", null, keep(text)));

test("brand and model names are kept whole at their hyphens", () => {
  for (const name of ["ל-CAN-AM", "קאן-אם", "Sea-Doo", "MT-07", "4-seat"]) {
    expect(html(`x ${name} y`)).toBe(`<h1>x <span class="whitespace-nowrap">${name}</span> y</h1>`);
  }
  expect(html("Factory-match decals")).toBe("<h1>Factory-match decals</h1>");
});

test("each frame is where the vehicle is in the design's picture", async () => {
  for (const [code, { frame }] of Object.entries(demoRenders)) {
    const file = (await import("node:fs")).readdirSync("public/images/demo").find((f) => f.startsWith(`${code}_`))!;
    const { info } = await sharp(`public/images/demo/${file}`).flatten({ background: "#fff" }).trim({ threshold: 20 }).toBuffer({ resolveWithObject: true });
    expect(Math.abs(-info.trimOffsetLeft! - frame[0]), code).toBeLessThan(8);
    expect(Math.abs(info.width - (frame[2] - frame[0])), code).toBeLessThan(16);
    expect(Math.abs(info.height - (frame[3] - frame[1])), code).toBeLessThan(16);
    expect(framed(frame).aspect).toBeGreaterThan(0.9);
  }
});
