import skillsData from "@/data/skills.json";
import type { BenchmarkReport, KeywordHit, KeywordReport } from "./types";
import { hasCaseSensitiveWord, hasWholeTerm, normaliseForMatch, percent } from "./text";

export interface SkillTerm {
  id: string;
  label: string;
  aliases: string[];
  tags: string[];
  /** Aliases that must match with exact capitalisation ("Go", "R"). */
  caseSensitive?: string[];
  /** What the skill is, in plain language, for a student who has not met it yet. */
  what?: string;
}

const TERMS: SkillTerm[] = (skillsData as { terms: SkillTerm[] }).terms;

export function lexicon(): SkillTerm[] {
  return TERMS;
}

export function termById(id: string): SkillTerm | undefined {
  return TERMS.find((t) => t.id === id);
}

/** Term ids whose label or any alias appears as a whole word/phrase in the text. */
export function findTermIds(text: string): Set<string> {
  const normalised = normaliseForMatch(text);
  const found = new Set<string>();
  for (const term of TERMS) {
    const matched = term.aliases.some((alias) =>
      term.caseSensitive?.includes(alias)
        ? hasCaseSensitiveWord(text, alias)
        : hasWholeTerm(normalised, alias),
    );
    if (matched) found.add(term.id);
  }
  return found;
}

/**
 * Keyword coverage, weighted by how much each term matters:
 *  - a core skill for the role is worth 3
 *  - a secondary skill for the role is worth 2
 *  - a term that only appears in this job description is worth 1
 * A term counts as matched only when it is actually present in the CV text.
 */
export function analyseKeywords(cvText: string, jobText: string, benchmark: BenchmarkReport): KeywordReport {
  const cvTerms = findTermIds(cvText);
  const jobTerms = findTermIds(jobText);
  const coreIds = new Set(benchmark.skills.filter((s) => s.required).map((s) => s.id));
  const niceIds = new Set(benchmark.skills.filter((s) => !s.required).map((s) => s.id));

  const relevant = new Set<string>([...jobTerms, ...coreIds, ...niceIds]);
  const hits: KeywordHit[] = [];

  for (const id of relevant) {
    const term = termById(id);
    if (!term) continue;
    const inJob = jobTerms.has(id);
    const inBenchmark = coreIds.has(id) || niceIds.has(id);
    const required = coreIds.has(id);
    const weight = required ? 3 : niceIds.has(id) ? 2 : 1;
    hits.push({
      id,
      label: term.label,
      what: term.what,
      inCV: cvTerms.has(id),
      source: inJob && inBenchmark ? "both" : inJob ? "job" : "benchmark",
      weight,
      required,
    });
  }

  hits.sort((a, b) => {
    if (a.inCV !== b.inCV) return a.inCV ? 1 : -1;
    if (b.weight !== a.weight) return b.weight - a.weight;
    return a.label.localeCompare(b.label);
  });

  const totalWeight = hits.reduce((sum, h) => sum + h.weight, 0);
  const matchedWeight = hits.filter((h) => h.inCV).reduce((sum, h) => sum + h.weight, 0);

  const jobTotal = hits.filter((h) => h.source === "job" || h.source === "both");
  const jobMatched = jobTotal.filter((h) => h.inCV);

  return {
    coverage: percent(matchedWeight, totalWeight),
    matched: hits.filter((h) => h.inCV),
    missing: hits.filter((h) => !h.inCV),
    jobOnly: hits.filter((h) => h.source === "job"),
    benchmarkCoverage: percent(matchedWeight, totalWeight),
    jobCoverage: percent(
      jobMatched.reduce((s, h) => s + h.weight, 0),
      jobTotal.reduce((s, h) => s + h.weight, 0),
    ),
  };
}
