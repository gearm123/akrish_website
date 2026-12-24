/**
 * No main page is wider than the screen. Uses the running dev server (or WIDTH_URL), and
 * starts one for the length of the test when there is none. Needs Chrome or Edge.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { chromium, type Browser } from "playwright-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const paths = [
  "/", "/cart", "/checkout", "/search", "/terms",
  "/off-road", "/off-road/sets", "/off-road/can-am", "/off-road/can-am/maverick-x3",
  "/atv", "/electric-atvs", "/motorcycles", "/scooters", "/e-scooters", "/kids",
  "/vehicle-branding", "/jet-skis", "/boat-mats", "/accessories",
  "/kits/jet-ski-mat-set-by-model-choice-of-colour-and-texture-95",
];
const pages = paths.flatMap((path) => [path, path === "/" ? "/en" : `/en${path}`]);
const widths = [360, 390, 768];

let base = process.env.WIDTH_URL ?? "http://localhost:3000";
let server: ChildProcess | undefined;
let browser: Browser;

const answers = () => fetch(base, { signal: AbortSignal.timeout(60_000) }).then((r) => r.ok, () => false);

async function launch() {
  for (const channel of ["chrome", "msedge"]) {
    try {
      return await chromium.launch({ channel });
    } catch {}
  }
  return chromium.launch();
}

beforeAll(async () => {
  if (!(await answers())) {
    base = "http://localhost:3217";
    server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-p", "3217"], { stdio: "ignore" });
    for (let i = 0; i < 120 && !(await answers()); i++) await new Promise((done) => setTimeout(done, 500));
    if (!(await answers())) throw new Error("The dev server did not start.");
  }
  browser = await launch();
}, 180_000);

afterAll(async () => {
  await browser?.close();
  server?.kill();
});

describe("no page is wider than the screen", () => {
  it.each(widths)("at %ipx", async (width) => {
    const page = await browser.newPage({ viewport: { width, height: 800 }, isMobile: width < 768, hasTouch: true });
    const wide: string[] = [];
    for (const path of pages) {
      const response = await page.goto(base + path, { waitUntil: "load", timeout: 90_000 });
      if (!response?.ok()) wide.push(`${path}: status ${response?.status()}`);
      // Widgets that draw only in the browser are in place by then.
      await page.waitForTimeout(150);
      const scroll = await page.evaluate(() => document.documentElement.scrollWidth);
      if (scroll > width) wide.push(`${path}: ${scroll - width}px too wide`);
    }
    await page.close();
    expect(wide).toEqual([]);
  }, 600_000);
});
