import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { imageVersions } from "./image-versions";

const dir = mkdtempSync(join(tmpdir(), "pictures-"));
const file = join(dir, "images", "demo", "kit.webp");
const put = (content: string) => writeFileSync(file, content);

beforeAll(() => {
  mkdirSync(join(dir, "images", "demo"), { recursive: true });
  put("old picture");
});
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
  vi.unstubAllEnvs();
});

describe("picture addresses", () => {
  it("change when a file is replaced under the same name", () => {
    const before = imageVersions(dir)["/images/demo/kit.webp"];
    put("new picture");
    expect(before).toMatch(/^[0-9a-f]{8}$/);
    expect(imageVersions(dir)["/images/demo/kit.webp"]).not.toBe(before);
  });

  it("carry the hash in Hebrew and English pages", async () => {
    const versions = imageVersions();
    vi.stubEnv("IMAGE_VERSIONS", JSON.stringify(versions));
    vi.resetModules();
    const { default: Image } = await import("@/components/VersionedImage");
    const { buildMetadata } = await import("./seo");
    const kit = "/images/demo/SAMPLE-041_white-red_full.webp";
    const html = renderToStaticMarkup(createElement(Image, { src: kit, alt: "", width: 80, height: 60 }));
    expect(html).toContain(encodeURIComponent(`${kit}?v=${versions[kit]}`));
    for (const lang of ["he", "en"] as const) {
      const card = `/images/og/home-${lang}.png`;
      const shared = buildMetadata({ lang, path: "/", title: "t", description: "d", image: "home" });
      expect(JSON.stringify(shared.openGraph?.images)).toContain(`${card}?v=${versions[card]}`);
    }
  });

  it("are not bypassed by any page or component", () => {
    const sources = ["app", "components"].flatMap((root) =>
      readdirSync(root, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx")).map((f) => join(root, f)),
    );
    for (const path of sources) {
      if (path.endsWith("VersionedImage.tsx")) continue;
      expect(readFileSync(path, "utf8"), path).not.toMatch(/from "next\/image"/);
    }
  });
});
