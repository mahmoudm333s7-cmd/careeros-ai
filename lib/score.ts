import { computeScores, type ScoreReport } from "./scoring";
import { extractFacts, type CVFacts } from "./facts";
import { analyseKeywords } from "./keywords";
import { matchBenchmark, pickRole } from "./benchmark";
import type { BenchmarkReport, KeywordReport } from "./types";

export interface LocalScoreInput {
  cvText: string;
  jobTitle: string;
  jobText: string;
  roleId?: string | null;
}

export interface LocalScore {
  facts: CVFacts;
  benchmark: BenchmarkReport;
  keywords: KeywordReport;
  scores: ScoreReport;
}

/**
 * Everything the app can know without a model. Pure and deterministic, so the
 * same text always produces the same score, and so the browser can re-score an
 * edited line with no network call at all.
 */
export function scoreLocally(input: LocalScoreInput): LocalScore {
  const facts = extractFacts(input.cvText);
  const { role, matchedFrom } = pickRole(input.jobTitle, input.jobText, input.roleId);
  const benchmark = matchBenchmark(input.cvText, role, matchedFrom);
  const keywords = analyseKeywords(input.cvText, input.jobText, benchmark);
  const scores = computeScores(facts, keywords);
  return { facts, benchmark, keywords, scores };
}
