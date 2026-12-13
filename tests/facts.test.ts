import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { extractFacts } from "../lib/facts";
import { getBulletLines, isQuantified, normaliseForMatch, startsWithActionVerb } from "../lib/text";

const cv = readFileSync(join(process.cwd(), "tests", "fixtures", "cv.txt"), "utf8");

describe("text helpers", () => {
  it("normalises case, accents and punctuation", () => {
    expect(normaliseForMatch("C++ / C#, R&D")).toBe("c++ c# r d");
    expect(normaliseForMatch("Next.js and a/b testing")).toBe("next js and a b testing");
    expect(normaliseForMatch("Ünïcode  Text")).toBe("unicode text");
  });

  it("recognises bullet lines and strips their markers", () => {
    expect(getBulletLines("- one\n• two\n3. three\nnot a bullet")).toEqual(["one", "two", "three"]);
  });

  it("only treats a number with meaning as quantified", () => {
    expect(isQuantified("Cut runtime by 40%")).toBe(true);
    expect(isQuantified("Analysed 48 samples")).toBe(true);
    expect(isQuantified("Built a small pipeline")).toBe(false);
  });

  it("detects action verbs at the start of a bullet", () => {
    expect(startsWithActionVerb("Analysed 48 RNA-seq samples")).toBe(true);
    expect(startsWithActionVerb("Responsible for analysis")).toBe(false);
  });
});

describe("extractFacts", () => {
  const facts = extractFacts(cv);

  it("counts bullets and how many are quantified", () => {
    expect(facts.bulletCount).toBeGreaterThanOrEqual(6);
    expect(facts.quantifiedBullets).toBeGreaterThanOrEqual(5);
    expect(facts.quantifiedBullets).toBeLessThanOrEqual(facts.bulletCount);
  });

  it("finds the sections that are actually there", () => {
    expect(facts.sections.summary).toBe(true);
    expect(facts.sections.experience).toBe(true);
    expect(facts.sections.education).toBe(true);
    expect(facts.sections.skills).toBe(true);
    expect(facts.sections.projects).toBe(true);
    expect(facts.sections.languages).toBe(true);
  });

  it("finds contact details and date ranges", () => {
    expect(facts.hasEmail).toBe(true);
    expect(facts.hasPhone).toBe(true);
    expect(facts.hasLinkedIn).toBe(true);
    expect(facts.hasGitHub).toBe(true);
    expect(facts.dateRangeCount).toBeGreaterThanOrEqual(2);
  });

  it("reports a missing section on a CV that lacks it", () => {
    const bare = extractFacts("John Doe\njohn@example.com\n\nEXPERIENCE\n- did some work\n");
    expect(bare.sections.experience).toBe(true);
    expect(bare.sections.education).toBe(false);
    expect(bare.sections.skills).toBe(false);
  });
});
