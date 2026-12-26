import { describe, expect, it } from "vitest";
import { blocks, plainText, spans } from "./rich";

describe("formatted text", () => {
  it("reads bold, links and lists", () => {
    expect(spans("a **b** [c](https://x.il) d")).toEqual([{ text: "a " }, { text: "b", bold: true }, { text: " " }, { text: "c", href: "https://x.il" }, { text: " d" }]);
    expect(blocks(["פסקה", "- אחת", "- שתיים", "", "עוד"]).map((b) => [b.list, b.lines.length])).toEqual([[false, 1], [true, 2], [false, 1]]);
  });

  it("leaves a link that could run code as typed", () => {
    for (const href of ["javascript:alert(1)", "//evil.example", "data:text/html,x"]) expect(spans(`[x](${href})`).some((s) => s.href)).toBe(false);
  });

  it("gives the words alone", () => {
    expect(plainText("**חשוב**\n- [כאן](/terms)")).toBe("חשוב\nכאן");
  });
});
