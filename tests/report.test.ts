import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildReportMarkdown } from "../lib/report";
import { scoreLocally } from "../lib/score";

const cvText = readFileSync(join(process.cwd(), "tests", "fixtures", "cv.txt"), "utf8");
const jobText = readFileSync(join(process.cwd(), "tests", "fixtures", "job.txt"), "utf8");

const local = scoreLocally({ cvText, jobTitle: "Bioinformatics Scientist", jobText });

describe("buildReportMarkdown", () => {
  it("writes the score, the subscores and the keyword groups", () => {
    const markdown = buildReportMarkdown({
      jobTitle: "Bioinformatics Scientist",
      fileName: "cv.txt",
      kind: "txt",
      pages: null,
      local,
      ai: null,
      aiError: "The written review is unavailable.",
      generatedAt: new Date().toISOString(),
    });
    expect(markdown).toContain("# CareerOS report - Bioinformatics Scientist");
    expect(markdown).toContain(`Overall score: ${local.scores.overall}/100`);
    expect(markdown).toContain("| Keyword match |");
    expect(markdown).toContain("Core (x3)");
    expect(markdown).toContain("The written review was unavailable");
    expect(markdown.length).toBeGreaterThan(900);
  });

  it("includes the AI section when the review exists", () => {
    const markdown = buildReportMarkdown({
      jobTitle: "Bioinformatics Scientist",
      fileName: "cv.txt",
      kind: "txt",
      pages: null,
      local,
      ai: {
        summary: "A focused CV.",
        strengths: [{ title: "Quantified work", detail: "Real numbers.", confidence: 0.9, reason: "In the bullets." }],
        gaps: [],
        rewrites: [{ before: "a", after: "b", why: "c", confidence: 0.5 }],
        keywordSuggestions: ["AWS"],
        droppedForHallucination: 0,
        model: "gemini-flash-lite-latest",
        stub: false,
        redactionNote: "Removed before sending: your name.",
      },
      aiError: null,
      generatedAt: new Date().toISOString(),
    });
    expect(markdown).toContain("### Strengths");
    expect(markdown).toContain("Quantified work");
    expect(markdown).toContain("Removed before sending");
  });
});
