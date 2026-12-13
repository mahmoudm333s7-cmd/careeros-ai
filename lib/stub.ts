import type { AIAnalysis, AIInput } from "./gemini";
import { getBulletLines } from "./text";

/**
 * A local stand-in for the AI step, for development and for the path where no
 * Gemini key exists. It never pretends to be the model: the API tags the whole
 * response with aiMode "stub" and the UI shows a red STUB badge. Its content is
 * derived mechanically from the same measured facts the real analysis uses, so
 * the layout can be exercised without inventing anything.
 */
export function stubAnalysis(input: AIInput): AIAnalysis {
  const missing = input.keywords.missing.slice(0, 6);
  const bullets = getBulletLines(input.cvText);

  return {
    model: "stub",
    summary:
      "STUB ANALYSIS. No AI model was called. These sentences are generated locally from the measured facts so the interface can be tested; they are not a recruiter's judgement.",
    strengths: input.facts.sectionsFound.slice(0, 4).map((section) => ({
      title: `Has a ${section} section`,
      detail: `The parser found a ${section} section, so an ATS can file this content where it expects it.`,
      confidence: 0.9,
      reason: "Detected from a heading in the extracted text.",
    })),
    gaps: missing.map((term) => ({
      title: `No ${term.label} in the CV`,
      detail: `This job asks for ${term.label} and the extracted CV text never mentions it.`,
      confidence: 0.8,
      reason: "Keyword set difference between the job description and the CV.",
    })),
    rewrites: bullets.slice(0, 2).map((line) => ({
      before: line.slice(0, 300),
      after: `${line.slice(0, 200)} [stub rewrite: lead with the outcome and add a number]`,
      why: "Stub rewrite, kept so the layout can be checked.",
      confidence: 0.2,
    })),
    keywordSuggestions: missing.map((m) => m.label),
    droppedRewrites: 0,
  };
}
