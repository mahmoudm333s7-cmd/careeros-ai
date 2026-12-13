import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { analyseKeywords, findTermIds } from "../lib/keywords";
import { matchBenchmark, roleById } from "../lib/benchmark";

const cv = readFileSync(join(process.cwd(), "tests", "fixtures", "cv.txt"), "utf8");
const job = readFileSync(join(process.cwd(), "tests", "fixtures", "job.txt"), "utf8");

describe("findTermIds", () => {
  it("finds multi-word and punctuated skills", () => {
    const found = findTermIds("I use Next.js, TypeScript and scikit-learn daily.");
    expect(found.has("nextjs")).toBe(true);
    expect(found.has("typescript")).toBe(true);
    expect(found.has("sklearn")).toBe(true);
  });

  it("matches a single letter skill only as a whole word", () => {
    expect(findTermIds("R and Python").has("r")).toBe(true);
    expect(findTermIds("React and Rust").has("r")).toBe(false);
  });

  it("treats a/b testing as the same term as AB testing", () => {
    expect(findTermIds("ran a/b tests").has("abtesting")).toBe(true);
  });

  it("does not match go inside another word", () => {
    expect(findTermIds("a good outcome").has("go")).toBe(false);
    expect(findTermIds("written in Go").has("go")).toBe(true);
  });
});

describe("analyseKeywords", () => {
  const role = roleById("bioinformatics-scientist")!;
  const benchmark = matchBenchmark(cv, role);
  const report = analyseKeywords(cv, job, benchmark);

  it("keeps every missing term genuinely absent from the CV", () => {
    const cvTerms = findTermIds(cv);
    for (const missing of report.missing) {
      expect(cvTerms.has(missing.id)).toBe(false);
    }
  });

  it("keeps every matched term genuinely present", () => {
    const cvTerms = findTermIds(cv);
    for (const matched of report.matched) {
      expect(cvTerms.has(matched.id)).toBe(true);
    }
  });

  it("finds the gaps this job really has", () => {
    const missingIds = report.missing.map((m) => m.id);
    expect(missingIds).toContain("aws");
    expect(missingIds).not.toContain("r");
    expect(missingIds).not.toContain("python");
  });

  it("scores coverage as a weighted percentage between 0 and 100", () => {
    expect(report.coverage).toBeGreaterThan(0);
    expect(report.coverage).toBeLessThan(100);
  });

  it("weights a core skill above a term that only appears in the posting", () => {
    const core = report.missing.find((m) => m.required);
    const jobOnly = report.missing.find((m) => m.source === "job");
    if (core && jobOnly) expect(core.weight).toBeGreaterThan(jobOnly.weight);
  });
});
