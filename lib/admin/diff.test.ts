import { describe, expect, it } from "vitest";
import { describe as changes } from "./diff";

const plain = (lines: string[]) => lines.map((l) => l.replace(/[⁨⁩]/g, ""));

describe("what the log says", () => {
  it("shows a long text from where it changed", () => {
    const text = (city: string) => `צרו קשר עם AKRISH בטלפון או בוואטסאפ, או הגיעו לבית העסק ב${city}: להב 46. כאן גם קישור.`;
    const rows = (city: string) => [{ table: "ui_texts" as const, rows: [{ key: "a", text_he: text(city) }] }];
    const [line] = plain(changes(rows("כרמיאל"), rows("עכו")));
    const [was, now] = line.split(" ← ");
    expect(was).toContain("בכרמיאל");
    expect(now).toContain("בעכו");
  });
});
