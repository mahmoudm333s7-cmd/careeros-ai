import { describe, expect, it } from "vitest";
import { suggestLine } from "../lib/suggest";

describe("suggestLine", () => {
  it("rewrites a weak opening with a verb", () => {
    const suggestion = suggestLine("- Responsible for data analysis tasks");
    expect(suggestion).not.toBeNull();
    expect(suggestion!.after.toLowerCase()).not.toContain("responsible for");
    expect(suggestion!.after.startsWith("Analysed")).toBe(true);
    expect(suggestion!.missingNumber).toBe(true);
    expect(suggestion!.after).toMatch(/\[N\]/);
  });

  it("keeps a line that already has a number and a verb unchanged", () => {
    expect(suggestLine("- Cut report time by 40% with a Python script")).toBeNull();
  });

  it("adds a number placeholder when the verb is there but the number is not", () => {
    const suggestion = suggestLine("- Built a reporting pipeline for the team");
    expect(suggestion).not.toBeNull();
    expect(suggestion!.after).toMatch(/Add the scale/);
  });

  it("ignores lines that are not bullets", () => {
    expect(suggestLine("EXPERIENCE")).toBeNull();
    expect(suggestLine("Some prose line about the role")).toBeNull();
  });
});
