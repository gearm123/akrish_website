import { describe, expect, it } from "vitest";
import { addBusinessDays } from "./business-days";

describe("addBusinessDays", () => {
  it.each([
    ["2026-12-20T10:00:00Z", "2026-12-24"], // Sunday
    ["2026-12-23T10:00:00Z", "2026-12-29"], // Wednesday: skips Friday and Saturday
    ["2026-12-25T10:00:00Z", "2026-12-30"], // Friday
    ["2026-12-23T22:30:00Z", "2026-12-30"], // already Thursday in Israel
  ])("from %s is %s", (from, due) => {
    expect(addBusinessDays(new Date(from), 4)).toBe(due);
  });
});
