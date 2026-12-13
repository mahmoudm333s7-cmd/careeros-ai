import { describe, expect, it } from "vitest";
import { hasPlaceholder, splitPlaceholders } from "../lib/placeholders";
import { categoriseLine, WHY } from "../lib/why";

describe("splitPlaceholders", () => {
  it("finds bracketed placeholders and keeps the surrounding text", () => {
    const segments = splitPlaceholders('Cut report time by [X%] across [number] projects');
    expect(segments.filter((s) => s.placeholder).map((s) => s.text)).toEqual(["[X%]", "[number]"]);
    expect(segments.map((s) => s.text).join("")).toBe("Cut report time by [X%] across [number] projects");
  });

  it("leaves ordinary text alone", () => {
    expect(splitPlaceholders("Cut report time by 40%").every((s) => !s.placeholder)).toBe(true);
    expect(hasPlaceholder("Cut report time by 40%")).toBe(false);
  });

  it("does not treat a markdown link as a placeholder", () => {
    expect(splitPlaceholders("see [the docs](https://example.com)").filter((s) => s.placeholder)).toHaveLength(1);
  });

  it("flags the rule-based template", () => {
    expect(hasPlaceholder('across [N] projects, cutting [what] by [N]%')).toBe(true);
  });
});

describe("categoriseLine", () => {
  it("names a duty opener", () => {
    expect(categoriseLine("- Responsible for data analysis tasks")).toBe("weakOpener");
    expect(categoriseLine("- Worked with databases")).toBe("weakOpener");
  });

  it("names a missing result", () => {
    expect(categoriseLine("- Built the weekly reporting pipeline")).toBe("noResult");
  });

  it("names vague scope for a short line with a number", () => {
    expect(categoriseLine("- Ran 3 reports")).toBe("vagueScope");
  });

  it("falls back to the generic explanation", () => {
    expect(categoriseLine("- Analysed 48 RNA-seq samples with DESeq2 and reported 342 genes")).toBe("generic");
  });

  it("every category has human-written text", () => {
    for (const text of Object.values(WHY)) expect(text.length).toBeGreaterThan(40);
  });
});
