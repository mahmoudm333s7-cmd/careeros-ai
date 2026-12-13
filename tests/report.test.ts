import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { analyse } from "../lib/analyse";
import { buildMarkdownReport } from "../lib/report";

const cvText = readFileSync(join(process.cwd(), "tests", "fixtures", "cv.txt"), "utf8");
const jobText = readFileSync(join(process.cwd(), "tests", "fixtures", "job.txt"), "utf8");

describe("buildMarkdownReport", () => {
  it("produces a readable report with the score, the subscores and the gaps", async () => {
    const result = await analyse({
      cvText,
      fileName: "cv.txt",
      fileKind: "txt",
      pages: null,
      jobTitle: "Bioinformatics Scientist",
      jobText,
      apiKey: "",
      mode: "stub",
      rateLimit: { limit: 3, remaining: 2, resetAt: new Date().toISOString() },
    });
    const markdown = buildMarkdownReport(result);
    expect(markdown).toContain("# CareerOS report - Bioinformatics Scientist");
    expect(markdown).toContain(`Overall ATS score: ${result.scores.overall}/100`);
    expect(markdown).toContain("## Subscores");
    expect(markdown).toContain("| Keyword match |");
    expect(markdown).toContain("STUB AI");
    expect(markdown.length).toBeGreaterThan(800);
  });
});
