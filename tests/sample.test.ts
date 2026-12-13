import { describe, expect, it } from "vitest";
import { SAMPLE, SAMPLE_CV, SAMPLE_JOB } from "../lib/sample";
import { scoreLocally } from "../lib/score";
import { getBulletLines } from "../lib/text";

describe("the sample fixture", () => {
  const local = scoreLocally({ cvText: SAMPLE_CV, jobTitle: "Data Analyst", jobText: SAMPLE_JOB });

  it("shows the score the real scorer returns", () => {
    expect(SAMPLE.score).toBe(local.scores.overall);
    expect(SAMPLE.band).toBe(local.scores.band);
    expect(SAMPLE.subscores.map((s) => s.score)).toEqual(local.scores.subscores.map((s) => s.score));
  });

  it("counts opportunities from the data, not from a constant", () => {
    expect(SAMPLE.opportunities).toBe(SAMPLE.weakLines.length + SAMPLE.missingKeywords.length);
    expect(SAMPLE.opportunities).toBeGreaterThan(2);
  });

  it("has weak lines to show and one measurable line", () => {
    expect(SAMPLE.weakLines.length).toBeGreaterThanOrEqual(2);
    expect(SAMPLE.weakLines.every((line) => line.tone === "warn" || line.tone === "bad")).toBe(true);
    expect(SAMPLE.measurableLine).toContain("40%");
  });

  it("takes its missing keywords from the scorer", () => {
    const missing = local.keywords.missing.map((hit) => hit.label);
    for (const keyword of SAMPLE.missingKeywords) expect(missing).toContain(keyword);
    expect(SAMPLE.missingKeywords.length).toBeGreaterThan(0);
  });

  it("uses every bullet of the sample CV", () => {
    expect(SAMPLE.weakLines.length + 1).toBe(getBulletLines(SAMPLE_CV).length);
  });

  it("scores in the range the sample copy talks about", () => {
    expect(SAMPLE.score).toBeGreaterThan(30);
    expect(SAMPLE.score).toBeLessThan(90);
  });
});
