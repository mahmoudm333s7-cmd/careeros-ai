import { computeScores } from "./scoring";
import { extractFacts, SECTION_LABELS } from "./facts";
import { analyseKeywords } from "./keywords";
import { BENCHMARK_REVIEWED, matchBenchmark, pickRole } from "./benchmark";
import { recommendCourses } from "./courses";
import { analyseWithGemini, type AIAnalysis } from "./gemini";
import { stubAnalysis } from "./stub";
import type { AnalysisResult } from "./types";
import type { FileKind } from "./parse";

export interface AnalyseRequest {
  cvText: string;
  fileName: string;
  fileKind: FileKind;
  pages: number | null;
  jobTitle: string;
  jobText: string;
  roleId?: string | null;
  apiKey: string;
  model?: string | null;
  mode: "gemini" | "stub";
  warnings?: string[];
  rateLimit: { limit: number; remaining: number; resetAt: string };
}

export async function analyse(request: AnalyseRequest): Promise<AnalysisResult> {
  const started = Date.now();

  const facts = extractFacts(request.cvText);
  const { role, matchedFrom } = pickRole(request.jobTitle, request.jobText, request.roleId);
  const benchmark = matchBenchmark(request.cvText, role, matchedFrom);
  const keywords = analyseKeywords(request.cvText, request.jobText, benchmark);
  const scores = computeScores(facts, keywords);

  const aiInput = {
    apiKey: request.apiKey,
    model: request.model,
    jobTitle: request.jobTitle,
    jobText: request.jobText,
    cvText: request.cvText,
    facts,
    benchmark,
    keywords,
  };

  const ai: AIAnalysis =
    request.mode === "stub" ? stubAnalysis(aiInput) : await analyseWithGemini(aiInput);

  const gapText = [...ai.gaps.map((g) => `${g.title} ${g.detail}`), ...ai.keywordSuggestions].join(" ");
  const courses = recommendCourses(keywords, gapText, 8);

  const notes: string[] = [];
  if (request.mode === "stub") {
    notes.push(
      "The AI findings in this report come from the local stub, not from Gemini. Scores and keywords are real measurements of your CV.",
    );
  }
  if (benchmark.matchedFrom === "fallback") {
    notes.push(
      `We could not match "${request.jobTitle}" to one of our ${13} role benchmarks, so we compared against ${benchmark.roleTitle}. Pick the role yourself in the form for a sharper comparison.`,
    );
  }
  if (benchmark.matchedFrom === "job-text") {
    notes.push(
      `The job title did not name a known role, so the benchmark was taken from the body of the job description (${benchmark.roleTitle}).`,
    );
  }
  if (ai.droppedRewrites > 0) {
    notes.push(
      `${ai.droppedRewrites} suggested rewrite${ai.droppedRewrites === 1 ? " was" : "s were"} discarded because the line it claimed to rewrite is not in your CV.`,
    );
  }
  if (keywords.missing.length === 0) {
    notes.push("No tracked keyword from this posting or the role benchmark is missing from your CV.");
  }
  for (const warning of request.warnings ?? []) notes.push(warning);
  notes.push(
    `Role benchmark last reviewed ${BENCHMARK_REVIEWED}. Course links last checked the same day.`,
  );

  return {
    ok: true,
    meta: {
      generatedAt: new Date().toISOString(),
      durationMs: Date.now() - started,
      aiMode: request.mode,
      model: request.mode === "stub" ? null : ai.model,
      benchmarkReviewed: BENCHMARK_REVIEWED,
      rateLimit: request.rateLimit,
    },
    cv: {
      fileName: request.fileName,
      fileKind: request.fileKind,
      pages: request.pages,
      words: facts.wordCount,
      bullets: facts.bulletCount,
      quantifiedBullets: facts.quantifiedBullets,
      sectionsFound: facts.sectionsFound.map((k) => SECTION_LABELS[k]),
      sectionsMissing: facts.sectionsMissing.map((k) => SECTION_LABELS[k]),
    },
    job: { title: request.jobTitle, descriptionWords: request.jobText.split(/\s+/).filter(Boolean).length },
    scores,
    keywords,
    benchmark,
    ai: {
      summary: ai.summary,
      strengths: ai.strengths,
      gaps: ai.gaps,
      rewrites: ai.rewrites,
      keywordSuggestions: ai.keywordSuggestions,
      droppedForHallucination: ai.droppedRewrites,
    },
    courses,
    notes,
  };
}
