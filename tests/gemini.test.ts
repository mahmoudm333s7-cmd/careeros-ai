import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AIError, parseAIResponse, type AIInput } from "../lib/gemini";
import { extractFacts } from "../lib/facts";
import { analyseKeywords } from "../lib/keywords";
import { matchBenchmark, roleById } from "../lib/benchmark";

const cvText = readFileSync(join(process.cwd(), "tests", "fixtures", "cv.txt"), "utf8");
const jobText = readFileSync(join(process.cwd(), "tests", "fixtures", "job.txt"), "utf8");

const role = roleById("bioinformatics-scientist")!;
const benchmark = matchBenchmark(cvText, role);
const input: AIInput = {
  apiKey: "test",
  jobTitle: "Bioinformatics Scientist",
  jobText,
  cvText,
  facts: extractFacts(cvText),
  benchmark,
  keywords: analyseKeywords(cvText, jobText, benchmark),
};

function payload(overrides: Record<string, unknown> = {}) {
  return JSON.stringify({
    summary: "A focused CV with real analysis work behind it.",
    strengths: [
      { title: "Quantified pipeline work", detail: "Cut runtime from 6 hours to 40 minutes.", confidence: 0.9, reason: "Stated in the experience bullets." },
    ],
    gaps: [
      {
        title: "No cloud experience",
        detail: "The posting asks for AWS and the CV never mentions it.",
        confidence: "high",
        reason: "No AWS anywhere in the text.",
        fix: "Add a Projects entry showing an analysis run on AWS S3, or list AWS in Skills with one example.",
      },
    ],
    rewrites: [
      {
        before: "Analysed 48 RNA-seq samples with DESeq2 and identified 342 differentially expressed genes at FDR 0.05",
        after: "Analysed 48 RNA-seq samples in DESeq2 and surfaced 342 differentially expressed genes at FDR 0.05, a set the lab took forward",
        why: "Leads with the outcome.",
        confidence: 0.8,
      },
      {
        before: "Managed a team of nine engineers at a company that does not exist",
        after: "Managed a team of nine engineers",
        why: "Invented line.",
        confidence: 0.5,
      },
    ],
    keywordSuggestions: ["AWS", "blockchain wizardry"],
    ...overrides,
  });
}

describe("parseAIResponse", () => {
  it("keeps a rewrite that is really in the CV and drops an invented one", () => {
    const result = parseAIResponse(payload(), input);
    expect(result.rewrites).toHaveLength(1);
    expect(result.rewrites[0].before).toContain("Analysed 48 RNA-seq samples");
    expect(result.droppedRewrites).toBe(1);
  });

  it("keeps only keyword suggestions that appear in the job description", () => {
    const result = parseAIResponse(payload(), input);
    expect(result.keywordSuggestions).toContain("AWS");
    expect(result.keywordSuggestions).not.toContain("blockchain wizardry");
  });

  it("drops a gap that offers no next step", () => {
    const raw = JSON.parse(payload());
    delete raw.gaps[0].fix;
    const result = parseAIResponse(JSON.stringify(raw), input);
    expect(result.gaps).toHaveLength(0);
  });

  it("keeps the fix text on a gap", () => {
    const result = parseAIResponse(payload(), input);
    expect(result.gaps[0].fix).toMatch(/AWS/);
  });

  it("normalises confidence written as a word", () => {
    const result = parseAIResponse(payload(), input);
    expect(result.gaps[0].confidence).toBe(0.85);
  });

  it("clamps a confidence given as a percentage", () => {
    const raw = JSON.parse(payload());
    raw.strengths[0].confidence = 92;
    const result = parseAIResponse(JSON.stringify(raw), input);
    expect(result.strengths[0].confidence).toBeCloseTo(0.92, 2);
  });

  it("recovers JSON wrapped in prose", () => {
    const result = parseAIResponse(`Here you go:\n${payload()}\nHope that helps.`, input);
    expect(result.strengths.length).toBe(1);
  });

  it("throws a readable error when there is no JSON at all", () => {
    expect(() => parseAIResponse("I cannot help with that.", input)).toThrow(AIError);
  });

  it("throws when the model returns nothing usable", () => {
    expect(() => parseAIResponse(JSON.stringify({ summary: "", strengths: [], gaps: [] }), input)).toThrow(AIError);
  });
});
