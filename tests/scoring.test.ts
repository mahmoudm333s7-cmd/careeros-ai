import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { extractFacts } from "../lib/facts";
import { analyseKeywords } from "../lib/keywords";
import { matchBenchmark, pickRole, roleById } from "../lib/benchmark";
import { WEIGHTS, bandFor, computeScores } from "../lib/scoring";

const cv = readFileSync(join(process.cwd(), "tests", "fixtures", "cv.txt"), "utf8");
const job = readFileSync(join(process.cwd(), "tests", "fixtures", "job.txt"), "utf8");

function scoreFor(cvText: string, jobText: string) {
  const facts = extractFacts(cvText);
  const { role } = pickRole("Bioinformatics Scientist", jobText);
  const benchmark = matchBenchmark(cvText, role);
  const keywords = analyseKeywords(cvText, jobText, benchmark);
  return { facts, benchmark, keywords, scores: computeScores(facts, keywords) };
}

describe("weights", () => {
  it("sum to exactly 100", () => {
    const total = Object.values(WEIGHTS).reduce((a, b) => a + b, 0);
    expect(total).toBe(100);
  });
});

describe("computeScores", () => {
  const { scores } = scoreFor(cv, job);

  it("produces all five subscores with reasons", () => {
    expect(scores.subscores).toHaveLength(5);
    for (const sub of scores.subscores) {
      expect(sub.score).toBeGreaterThanOrEqual(0);
      expect(sub.score).toBeLessThanOrEqual(100);
      expect(sub.reason.length).toBeGreaterThan(10);
      expect(sub.details.length).toBeGreaterThan(0);
    }
  });

  it("computes the overall score as the weighted average", () => {
    const expected = Math.round(scores.subscores.reduce((sum, s) => sum + s.score * s.weight, 0) / 100);
    expect(scores.overall).toBe(expected);
  });

  it("scores a strong, on-target CV higher than a weak one", () => {
    const weak = "Jane Doe\njane@example.com\n\nEXPERIENCE\n- Helped the team with various tasks as needed.\n";
    const weakScores = scoreFor(weak, job).scores;
    expect(scores.overall).toBeGreaterThan(weakScores.overall);
  });

  it("penalises a CV with no contact details", () => {
    const noContact = cv.replace(/mahmoud\.khalaf@example\.com/g, "").replace(/\+20 102 323 7934/g, "");
    const facts = extractFacts(noContact);
    expect(facts.hasEmail).toBe(false);
    const role = roleById("bioinformatics-scientist")!;
    const withContact = computeScores(extractFacts(cv), analyseKeywords(cv, job, matchBenchmark(cv, role)));
    const without = computeScores(facts, analyseKeywords(noContact, job, matchBenchmark(noContact, role)));
    const formatting = (report: typeof withContact) => report.subscores.find((s) => s.key === "formatting")!.score;
    expect(formatting(without)).toBeLessThan(formatting(withContact));
  });

  it("maps scores to a band", () => {
    expect(bandFor(92)).toBe("Strong match");
    expect(bandFor(75)).toBe("Promising, needs tightening");
    expect(bandFor(60)).toBe("Borderline");
    expect(bandFor(45)).toBe("Weak match");
    expect(bandFor(10)).toBe("Off target");
  });
});
