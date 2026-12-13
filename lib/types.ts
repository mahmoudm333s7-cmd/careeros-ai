export type SubScoreKey =
  | "keywordMatch"
  | "sections"
  | "achievements"
  | "formatting"
  | "length";

export interface SubScore {
  key: SubScoreKey;
  label: string;
  score: number;
  weight: number;
  reason: string;
  details: string[];
  /** A concrete next step, never a bare diagnosis. */
  fix: string;
}

export interface KeywordHit {
  id: string;
  label: string;
  /** Plain-language explanation of what the skill is and why this role wants it. */
  what?: string;
  inCV: boolean;
  /** where the term came from: the role benchmark, the job description, or both */
  source: "benchmark" | "job" | "both";
  weight: number;
  required: boolean;
}

export interface KeywordReport {
  coverage: number;
  matched: KeywordHit[];
  missing: KeywordHit[];
  jobOnly: KeywordHit[];
  benchmarkCoverage: number;
  jobCoverage: number;
}

export interface Finding {
  title: string;
  detail: string;
  confidence: number;
  reason: string;
  /** What to add, and where. Empty on strengths. */
  fix?: string;
}

export interface Rewrite {
  before: string;
  after: string;
  why: string;
  confidence: number;
}

export interface CourseMatch {
  id: string;
  title: string;
  provider: string;
  url: string;
  free: boolean;
  price: string | null;
  hours: number | null;
  level: string;
  matchedSkills: string[];
  why: string;
}

export interface BenchmarkSkill {
  id: string;
  label: string;
  present: boolean;
  required: boolean;
  weight: number;
}

export interface BenchmarkReport {
  roleId: string;
  roleTitle: string;
  matchedFrom: "selection" | "job-title" | "job-text" | "fallback";
  coverage: number;
  skills: BenchmarkSkill[];
}

export interface CVSummary {
  fileName: string;
  fileKind: "pdf" | "docx" | "txt";
  pages: number | null;
  words: number;
  bullets: number;
  quantifiedBullets: number;
  sectionsFound: string[];
  sectionsMissing: string[];
}

export interface AnalysisResult {
  ok: true;
  meta: {
    generatedAt: string;
    durationMs: number;
    aiMode: "gemini" | "stub";
    model: string | null;
    benchmarkReviewed: string;
    rateLimit: { limit: number; remaining: number; resetAt: string };
  };
  cv: CVSummary;
  job: { title: string; descriptionWords: number };
  scores: {
    overall: number;
    band: string;
    subscores: SubScore[];
    headline: string;
  };
  keywords: KeywordReport;
  benchmark: BenchmarkReport;
  ai: {
    summary: string;
    strengths: Finding[];
    gaps: Finding[];
    rewrites: Rewrite[];
    keywordSuggestions: string[];
    droppedForHallucination: number;
  };
  courses: CourseMatch[];
  notes: string[];
}

export interface ApiError {
  ok: false;
  error: {
    code: string;
    message: string;
    hint?: string;
  };
}

export interface AIExplanation {
  summary: string;
  strengths: Finding[];
  gaps: Finding[];
  rewrites: Rewrite[];
  keywordSuggestions: string[];
  droppedForHallucination: number;
  model: string | null;
  stub: boolean;
  redactionNote: string;
}
