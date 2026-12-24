import { describe, expect, it } from "vitest";
import { toEmbed } from "./embed";

describe("toEmbed", () => {
  it.each([
    ["https://www.youtube.com/watch?v=abcdefghijk&t=3", "https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=1&rel=0&playsinline=1", false],
    ["https://youtu.be/abcdefghijk", "https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=1&rel=0&playsinline=1", false],
    ["https://youtube.com/shorts/abcdefghijk", "https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=1&rel=0&playsinline=1", true],
    ["https://www.instagram.com/reel/Abc_1-2/", "https://www.instagram.com/reel/Abc_1-2/embed", true],
    ["https://www.youtube.com/watch?v=abcdefghijk&start=12", "https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=1&rel=0&playsinline=1&start=12", false],
  ])("builds a player for %s", (url, src, tall) => {
    expect(toEmbed(url)).toEqual({ src, tall });
  });

  it("uses TikTok's embed page and keeps a link to the video", () => {
    const url = "https://www.tiktok.com/@some.one/video/1234567890";
    expect(toEmbed(url)).toEqual({ src: "https://www.tiktok.com/embed/v2/1234567890", tall: true, tiktok: { watchUrl: url } });
  });

  it.each(["", "not a url", "http://youtu.be/abcdefghijk", "https://youtube.com.evil.test/watch?v=abcdefghijk", "https://www.tiktok.com/@someone"])(
    "rejects %j",
    (url) => {
      expect(toEmbed(url)).toBeNull();
    },
  );
});
