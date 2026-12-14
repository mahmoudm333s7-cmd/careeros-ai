import type { CVFacts } from "./facts";
import type { BenchmarkReport, Finding, KeywordReport, Rewrite } from "./types";
import { normaliseForMatch } from "./text";

export type AIErrorCode =
  | "not_configured"
  | "auth"
  | "quota"
  | "unavailable"
  | "bad_output"
  | "timeout";

export class AIError extends Error {
  code: AIErrorCode;
  constructor(code: AIErrorCode, message: string) {
    super(message);
    this.name = "AIError";
    this.code = code;
  }
}

export interface AIAnalysis {
  summary: string;
  strengths: Finding[];
  gaps: Finding[];
  rewrites: Rewrite[];
  keywordSuggestions: string[];
  model: string;
  droppedRewrites: number;
}

export type OutputLanguage = "en" | "ar";

export interface AIInput {
  apiKey: string;
  /** Language of the written review. The score and the counts never change. */
  outputLanguage?: OutputLanguage;
  model?: string | null;
  jobTitle: string;
  jobText: string;
  cvText: string;
  facts: CVFacts;
  benchmark: BenchmarkReport;
  keywords: KeywordReport;
}

const API_ROOT = "https://generativelanguage.googleapis.com/v1beta/models";
/**
 * Google retires model names for new API keys: gemini-2.5-flash returns 404
 * "no longer available to new users" as of December 2026, so this uses the
 * -latest aliases, which follow whatever Google currently serves.
 *
 * It is the lite tier on purpose. Measured on 2026-12-13 with this exact prompt:
 * gemini-flash-lite-latest answered in 2.5s, gemini-flash-latest in 82s, which
 * would blow the 60s serverless limit. A CV review does not need the bigger
 * model; the rewrite and keyword validation in this file is what keeps the
 * output honest, not the model tier.
 */
const DEFAULT_MODEL = "gemini-flash-lite-latest";
const FALLBACK_MODELS = ["gemini-flash-lite-latest", "gemini-3.1-flash-lite", "gemini-flash-latest"];
const REVIEW_DEADLINE_MS = 50_000;
const MODEL_ATTEMPT_TIMEOUT_MS = 25_000;

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    summary: { type: "STRING" },
    strengths: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          title: { type: "STRING" },
          detail: { type: "STRING" },
          confidence: { type: "NUMBER" },
          reason: { type: "STRING" },
        },
        required: ["title", "detail", "confidence", "reason"],
        propertyOrdering: ["title", "detail", "confidence", "reason"],
      },
    },
    gaps: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          title: { type: "STRING" },
          detail: { type: "STRING" },
          confidence: { type: "NUMBER" },
          reason: { type: "STRING" },
          fix: { type: "STRING" },
        },
        required: ["title", "detail", "confidence", "reason", "fix"],
        propertyOrdering: ["title", "detail", "confidence", "reason", "fix"],
      },
    },
    rewrites: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          before: { type: "STRING" },
          after: { type: "STRING" },
          why: { type: "STRING" },
          confidence: { type: "NUMBER" },
        },
        required: ["before", "after", "why", "confidence"],
        propertyOrdering: ["before", "after", "why", "confidence"],
      },
    },
    keywordSuggestions: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: ["summary", "strengths", "gaps", "rewrites", "keywordSuggestions"],
  propertyOrdering: ["summary", "strengths", "gaps", "rewrites", "keywordSuggestions"],
};

const SYSTEM_PROMPT = `You are a senior technical recruiter who has screened thousands of CVs and knows how applicant tracking systems (ATS) read them.

Rules you never break:
- Only use evidence that is in the CV text you are given. Never invent employers, dates, metrics, tools or achievements. If a rewrite needs a number the CV does not contain, write the rewrite with a clearly marked placeholder such as [add %] instead of making one up.
- Every item carries a "confidence" between 0 and 1 for how sure you are that the finding is correct and actionable, and a "reason": one short sentence saying what in the CV (or its absence) led you there.
- "before" in a rewrite must be copied exactly from the CV text, character for character, and must be at least 25 characters long. "after" must keep the same facts and make the line stronger: concrete verb, outcome first, and quantified when the CV already supports the number.
- Be specific about this candidate and this job. No generic advice like "tailor your CV".
- Write in plain English at a professional register. No emoji, no exclamation marks.
- keywordSuggestions are terms from the job description that the CV is missing.
- Every gap must end with "fix": one sentence saying exactly what to add and where, in words the candidate could paste. Name the section or the line ("add a Projects entry titled ...", "append to the Skills line: ..."). A gap without a fix is not allowed; a diagnosis on its own is not useful. Only list terms that appear in the job description text you were given.`;

/**
 * The review can be written in Arabic while the CV stays in whatever language it
 * is. Quotes from the CV are never translated: "before" is a character-for-
 * character quote and "after" is a line the candidate pastes back into their own
 * CV, so both keep the CV's language.
 */
const ARABIC_REVIEW_INSTRUCTION = `OUTPUT LANGUAGE: Arabic (Modern Standard Arabic).
- Write summary, every strength title and detail, every gap title, detail, "reason" and "fix", every rewrite "why", and every keyword suggestion explanation in Modern Standard Arabic. The "reason" field is shown to the reader as "Why:", so it must be Arabic too.
- Never translate "before": it is a character-for-character quote from the CV.
- Never translate "after": it is a line the candidate pastes into their own CV, so it stays in the CV's language. If the CV is in English, "after" is in English even though the explanation around it is Arabic.
- Keep tool names, company names, universities and technology names in their original form inside the Arabic sentence.
- Write ATS as ATS, never as an Arabic phrase for applicant tracking systems: it is the term people use.
- Arabic technical writing, no dialect, no emoji, no exclamation marks. Numbers stay Western digits (1, 2, 3).
- Correct Arabic grammar, including gender agreement: السيرة الذاتية is feminine, so write "تقدم السيرة الذاتية" not "يقدم". Avoid literal translation of English idioms; write what an Arabic-speaking recruiter would write.`;

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}\n[...truncated for length]`;
}

function buildUserPrompt(input: AIInput): string {
  const { facts, benchmark, keywords } = input;
  const present = benchmark.skills.filter((s) => s.present).map((s) => s.label);
  const missing = benchmark.skills.filter((s) => !s.present).map((s) => s.label);

  return [
    `JOB TITLE: ${input.jobTitle}`,
    `ROLE BENCHMARK USED: ${benchmark.roleTitle} (benchmark coverage ${benchmark.coverage}%)`,
    `BENCHMARK SKILLS THE CV SHOWS: ${present.length ? present.join(", ") : "none"}`,
    `BENCHMARK SKILLS THE CV DOES NOT SHOW: ${missing.length ? missing.join(", ") : "none"}`,
    `TERMS THE JOB DESCRIPTION ASKS FOR THAT THE CV LACKS: ${
      keywords.missing.length ? keywords.missing.map((k) => k.label).join(", ") : "none"
    }`,
    "",
    "MEASURED FACTS (computed from the CV, do not recompute or contradict them):",
    `- words: ${facts.wordCount}; bullet points: ${facts.bulletCount}; bullets carrying a number: ${facts.quantifiedBullets}`,
    `- sections found: ${facts.sectionsFound.join(", ") || "none"}; missing: ${facts.sectionsMissing.join(", ") || "none"}`,
    `- contact: email ${facts.hasEmail ? "yes" : "no"}, phone ${facts.hasPhone ? "yes" : "no"}, LinkedIn ${facts.hasLinkedIn ? "yes" : "no"}, GitHub ${facts.hasGitHub ? "yes" : "no"}`,
    "",
    "JOB DESCRIPTION:",
    truncate(input.jobText, 5000),
    "",
    "CV TEXT (the whole document, as extracted):",
    truncate(input.cvText, 12000),
    "",
    "Produce:",
    "- summary: two sentences on how this CV reads against this job.",
    "- strengths: 3 to 5 items. Each needs a title (max 8 words), a detail that quotes or points at the CV, a confidence, and a one-line reason.",
    "- gaps: 4 to 8 items, ordered by how much they cost the candidate. Same shape as strengths, plus a fix field: what to add and where.",
    "- rewrites: 3 to 6 items, each improving one real line from the CV.",
    "- keywordSuggestions: up to 10 terms from the job description the CV is missing.",
  ].join("\n");
}

interface RawItem {
  title?: unknown;
  detail?: unknown;
  confidence?: unknown;
  reason?: unknown;
  fix?: unknown;
}

function asText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function asConfidence(value: unknown): number {
  let n: number;
  if (typeof value === "number") n = value;
  else if (typeof value === "string") {
    const lower = value.toLowerCase();
    if (lower === "high" || lower === "very high") n = 0.85;
    else if (lower === "medium") n = 0.6;
    else if (lower === "low") n = 0.35;
    else n = Number.parseFloat(lower);
  } else n = 0.5;
  if (!Number.isFinite(n)) n = 0.5;
  if (n > 1 && n <= 100) n = n / 100;
  return Math.min(1, Math.max(0, Math.round(n * 100) / 100));
}

function cleanFindings(value: unknown, limit: number, requireFix = false): Finding[] {
  if (!Array.isArray(value)) return [];
  const out: Finding[] = [];
  for (const raw of value.slice(0, limit * 2)) {
    const item = raw as RawItem;
    const title = asText(item.title, 120);
    const detail = asText(item.detail, 700);
    const reason = asText(item.reason, 240);
    const fix = asText(item.fix, 320);
    if (!title || !detail) continue;
    if (requireFix && !fix) continue; // a diagnosis without a next step does not ship
    out.push({
      title,
      detail,
      confidence: asConfidence(item.confidence),
      reason: reason || "Derived from the CV text.",
      ...(fix ? { fix } : {}),
    });
    if (out.length >= limit) break;
  }
  return out;
}

/**
 * Rewrites are the easiest place for a model to invent a line that is not in the
 * CV. Every "before" is checked against the real extracted text and dropped when
 * it is not there, so the report never shows a rewrite of a sentence the
 * candidate does not have.
 */
function cleanRewrites(value: unknown, cvText: string, limit: number): { rewrites: Rewrite[]; dropped: number } {
  if (!Array.isArray(value)) return { rewrites: [], dropped: 0 };
  const normalisedCv = normaliseForMatch(cvText);
  const rewrites: Rewrite[] = [];
  let dropped = 0;
  for (const raw of value.slice(0, limit * 3)) {
    const item = raw as { before?: unknown; after?: unknown; why?: unknown; confidence?: unknown };
    const before = asText(item.before, 400);
    const after = asText(item.after, 400);
    const why = asText(item.why, 300);
    if (!before || !after) {
      dropped += 1;
      continue;
    }
    const probe = normaliseForMatch(before);
    if (probe.length < 15 || !normalisedCv.includes(probe)) {
      dropped += 1;
      continue;
    }
    rewrites.push({
      before,
      after,
      why: why || "Stronger verb and a clearer outcome.",
      confidence: asConfidence(item.confidence),
    });
    if (rewrites.length >= limit) break;
  }
  return { rewrites, dropped };
}

function cleanKeywords(value: unknown, jobText: string, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  const normalisedJob = normaliseForMatch(jobText);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of value) {
    const term = asText(raw, 60);
    if (!term) continue;
    const probe = normaliseForMatch(term);
    if (probe.length < 2 || !normalisedJob.includes(probe)) continue;
    if (seen.has(probe)) continue;
    seen.add(probe);
    out.push(term);
    if (out.length >= limit) break;
  }
  return out;
}

interface GeminiResponse {
  candidates?: {
    content?: { parts?: { text?: string }[] };
    finishReason?: string;
  }[];
  promptFeedback?: { blockReason?: string };
}

async function callModel(model: string, input: AIInput, signal: AbortSignal): Promise<{ text: string }> {
  const url = `${API_ROOT}/${encodeURIComponent(model)}:generateContent`;
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": input.apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text:
                input.outputLanguage === "ar"
                  ? `${SYSTEM_PROMPT}\n\n${ARABIC_REVIEW_INSTRUCTION}`
                  : SYSTEM_PROMPT,
            },
          ],
        },
        contents: [{ role: "user", parts: [{ text: buildUserPrompt(input) }] }],
        generationConfig: {
          temperature: 0.35,
          topP: 0.9,
          maxOutputTokens: 2048,
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
        },
      }),
      signal,
    });
  } catch (error) {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new AIError("timeout", "The AI took too long to answer. Try again.");
    }
    throw new AIError("unavailable", "We could not reach the AI service. Check the connection and try again.");
  }

  if (response.status === 400) {
    const body = await response.text();
    if (/API key not valid|API_KEY_INVALID|invalid api key/i.test(body)) {
      throw new AIError("auth", "The Gemini API key was rejected. Check GEMINI_API_KEY.");
    }
    throw new AIError(
      "bad_output",
      "The AI rejected the request. This is usually a CV or job description that is too long.",
    );
  }
  if (response.status === 401 || response.status === 403) {
    throw new AIError("auth", "The Gemini API key was rejected. Check GEMINI_API_KEY.");
  }
  if (response.status === 404) {
    throw new AIError("unavailable", `The model ${model} is not available to this API key.`);
  }
  if (response.status === 429) {
    throw new AIError("quota", "The free Gemini quota for this key is used up right now. Try again in a minute.");
  }
  if (!response.ok) {
    throw new AIError("unavailable", `The AI service returned HTTP ${response.status}.`);
  }

  const data = (await response.json()) as GeminiResponse;
  if (data.promptFeedback?.blockReason) {
    throw new AIError("bad_output", `The AI refused this document (${data.promptFeedback.blockReason}).`);
  }
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text.trim()) {
    const reason = data.candidates?.[0]?.finishReason;
    throw new AIError(
      "bad_output",
      reason === "MAX_TOKENS"
        ? "The AI ran out of room before it finished. Shorten the job description and try again."
        : "The AI returned an empty answer. Try again.",
    );
  }
  return { text };
}

/** Exported so the validation rules can be tested without calling the model. */
export function parseAIResponse(text: string, input: AIInput): Omit<AIAnalysis, "model"> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end === -1 || end <= start) {
      throw new AIError("bad_output", "The AI did not return JSON. Try again.");
    }
    try {
      raw = JSON.parse(text.slice(start, end + 1));
    } catch {
      throw new AIError("bad_output", "The AI did not return valid JSON. Try again.");
    }
  }

  const record = raw as {
    summary?: unknown;
    strengths?: unknown;
    gaps?: unknown;
    rewrites?: unknown;
    keywordSuggestions?: unknown;
  };

  const strengths = cleanFindings(record.strengths, 6);
  const gaps = cleanFindings(record.gaps, 8, true);
  const { rewrites, dropped } = cleanRewrites(record.rewrites, input.cvText, 6);
  const summary = asText(record.summary, 600);

  if (!summary && strengths.length === 0 && gaps.length === 0) {
    throw new AIError("bad_output", "The AI returned an empty analysis. Try again.");
  }

  return {
    summary: summary || "The AI returned no summary, but the findings below were produced.",
    strengths,
    gaps,
    rewrites,
    keywordSuggestions: cleanKeywords(record.keywordSuggestions, input.jobText, 10),
    droppedRewrites: dropped,
  };
}

export async function analyseWithGemini(input: AIInput): Promise<AIAnalysis> {
  if (!input.apiKey) {
    throw new AIError(
      "not_configured",
      "No Gemini API key is configured, so no analysis can be produced. Set GEMINI_API_KEY and restart.",
    );
  }

  const preferred = input.model?.trim() || DEFAULT_MODEL;
  const models = Array.from(new Set([preferred, ...FALLBACK_MODELS]));
  const deadline = Date.now() + REVIEW_DEADLINE_MS;

  let lastError: AIError | null = null;
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) break;
      try {
        const { text } = await callModel(
          model,
          input,
          AbortSignal.timeout(Math.min(MODEL_ATTEMPT_TIMEOUT_MS, remaining)),
        );
        const parsed = parseAIResponse(text, input);
        return { ...parsed, model };
      } catch (error) {
        const aiError =
          error instanceof AIError
            ? error
            : new AIError("bad_output", "The AI returned something we could not read. Try again.");
        lastError = aiError;
        if (aiError.code === "unavailable" && /not available to this API key/.test(aiError.message)) break;
        if (aiError.code === "auth" || aiError.code === "quota" || aiError.code === "not_configured") throw aiError;
        if (attempt === 1 || deadline - Date.now() <= 1_700) break;
        await new Promise((resolve) => setTimeout(resolve, 1200));
      }
    }
  }

  if (Date.now() >= deadline) {
    throw new AIError("timeout", "The AI review took too long to finish. Your score is unaffected; try again.");
  }
  throw lastError ?? new AIError("unavailable", "The AI service did not answer. Try again.");
}
