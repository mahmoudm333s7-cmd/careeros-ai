import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { analyse } from "../lib/analyse";
import { AIError } from "../lib/gemini";

const cvText = readFileSync(join(process.cwd(), "tests", "fixtures", "cv.txt"), "utf8");
const jobText = readFileSync(join(process.cwd(), "tests", "fixtures", "job.txt"), "utf8");

const base = {
  cvText,
  fileName: "cv.txt",
  fileKind: "txt" as const,
  pages: null,
  jobTitle: "Bioinformatics Scientist",
  jobText,
  apiKey: "",
  rateLimit: { limit: 3, remaining: 2, resetAt: new Date(Date.now() + 86_400_000).toISOString() },
};

describe("analyse (stub mode)", () => {
  it("runs the whole pipeline and returns a complete report", async () => {
    const result = await analyse({ ...base, mode: "stub" });
    expect(result.ok).toBe(true);
    expect(result.meta.aiMode).toBe("stub");
    expect(result.meta.model).toBeNull();
    expect(result.scores.subscores).toHaveLength(5);
    expect(result.scores.overall).toBeGreaterThan(0);
    expect(result.cv.words).toBeGreaterThan(150);
    expect(result.benchmark.roleId).toBe("bioinformatics-scientist");
    expect(result.keywords.missing.length).toBeGreaterThan(0);
    expect(result.courses.length).toBeGreaterThan(0);
    expect(result.notes.some((note) => /stub/i.test(note))).toBe(true);
  });

  it("honours an explicitly chosen role", async () => {
    const result = await analyse({ ...base, mode: "stub", roleId: "data-analyst" });
    expect(result.benchmark.roleId).toBe("data-analyst");
    expect(result.benchmark.matchedFrom).toBe("selection");
  });

  it("says so when it had to infer the role", async () => {
    const result = await analyse({ ...base, mode: "stub", jobTitle: "Requisition 4471" });
    const inferred = result.benchmark.matchedFrom !== "selection" && result.benchmark.matchedFrom !== "job-title";
    if (inferred) {
      expect(result.notes.some((note) => /benchmark|inferred|closest/i.test(note))).toBe(true);
    }
  });

  it("never invents an analysis when the AI is unavailable", async () => {
    await expect(analyse({ ...base, mode: "gemini" })).rejects.toBeInstanceOf(AIError);
  });
});
