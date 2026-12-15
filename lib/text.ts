/** Text helpers shared by parsing, facts, keywords and scoring. No side effects. */

const BULLET_RE = /^\s*(?:[-•*·–—▪◦]|\d{1,2}[.)])\s+/;

export function normaliseWhitespace(input: string): string {
  return input
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Lowercase, strip accents, and reduce everything that is not a letter or digit
 * to a single space. Matching then happens on whole tokens, which is what stops
 * "R" matching inside "React" or "go" matching inside "good".
 */
export function normaliseForMatch(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\u0600-\u06ff+#]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function countWords(input: string): number {
  const cleaned = input.replace(/\s+/g, " ").trim();
  if (!cleaned) return 0;
  return cleaned.split(" ").length;
}

export function splitLines(input: string): string[] {
  return input.split("\n").map((l) => l.trimEnd());
}

export function isBulletLine(line: string): boolean {
  return BULLET_RE.test(line);
}

export function stripBulletMarker(line: string): string {
  return line.replace(BULLET_RE, "").trim();
}

export function getBulletLines(text: string): string[] {
  return splitLines(text)
    .filter(isBulletLine)
    .map(stripBulletMarker)
    .filter((l) => l.length > 0);
}

/**
 * Does this line look like a section heading rather than a sentence? Short,
 * mostly letters, no trailing full stop, and not a bullet.
 */
export function looksLikeHeading(line: string): boolean {
  const t = line.trim();
  if (!t || t.length > 48) return false;
  if (isBulletLine(t)) return false;
  if (/[.!?]$/.test(t)) return false;
  const letters = t.replace(/[^A-Za-z\u0600-\u06ff]/g, "");
  if (letters.length < 3) return false;
  return letters.length / t.length > 0.55;
}

const NUMBER_WITH_UNIT =
  /(?:\d[\d,.]*\s*(?:%|percent|k\b|m\b|bn\b|x\b|hours?|hrs?|days?|weeks?|months?|years?|yrs?|gb\b|tb\b|ms\b|seconds?))/i;
const CURRENCY = /[$£€]\s?\d/;
const TWO_PLUS_DIGITS = /\b\d{2,}\b/;
/** "4 lab members", "9 pathways", "18,000 cells": a count attached to a thing. */
const NUMBER_THEN_NOUN = /\b\d[\d,.]*\s+(?:[a-z-]+\s+){0,2}[a-z-]+s\b/i;

/**
 * A bullet counts as quantified when it carries a number a reader can check:
 * a unit, money, a two-digit figure, or a count attached to a plural noun.
 */
export function isQuantified(line: string): boolean {
  return (
    NUMBER_WITH_UNIT.test(line) ||
    CURRENCY.test(line) ||
    TWO_PLUS_DIGITS.test(line) ||
    NUMBER_THEN_NOUN.test(line)
  );
}

export const ACTION_VERBS = [
  "led","built","designed","developed","implemented","launched","created","delivered",
  "reduced","increased","improved","automated","optimised","optimized","streamlined",
  "migrated","scaled","analysed","analyzed","evaluated","validated","measured","quantified",
  "modelled","modeled","trained","deployed","maintained","refactored","architected","shipped",
  "managed","coordinated","mentored","trained","presented","published","authored","documented",
  "tested","debugged","diagnosed","resolved","negotiated","secured","integrated","configured",
  "established","introduced","replaced","consolidated","forecasted","identified","discovered",
  "accelerated","cut","saved","grew","doubled","tripled","eliminated","standardised","standardized",
  "wrote","run","ran","made","took","gave","kept","set","reviewed","organised","organized",
  "translated","taught","supervised","scheduled","planned","produced","prepared","processed","handled",
  "حللت","طورت","خفضت","أنشأت","بنيت","أتمت","صممت","قدمت","حسنت","سرعت","أدرت","قست",
];

const ACTION_VERB_SET = new Set(ACTION_VERBS);

export function startsWithActionVerb(bullet: string): boolean {
  const first = normaliseForMatch(bullet).split(" ")[0] ?? "";
  return ACTION_VERB_SET.has(first);
}

export function countFirstPerson(text: string): number {
  const matches = text.match(/\b(I|me|my|myself)\b/g);
  return matches ? matches.length : 0;
}

/**
 * Lines shouted in capitals. Section headings are supposed to be caps, so
 * anything that reads as a heading is left out; what is left is the thing that
 * actually hurts: a whole sentence in caps.
 */
export function countAllCapsLines(text: string, isHeading: (line: string) => boolean = () => false): number {
  return splitLines(text).filter((line) => {
    const t = line.trim();
    if (t.length < 25) return false;
    if (isHeading(t)) return false;
    const letters = t.replace(/[^A-Za-z]/g, "");
    return letters.length > 12 && letters === letters.toUpperCase();
  }).length;
}

/**
 * Whole-word/phrase match. Both sides go through normaliseForMatch first, so
 * "Next.js" and "next js" agree, and "R" never matches inside "React".
 */
export function hasWholeTerm(haystackNormalised: string, term: string): boolean {
  const needle = normaliseForMatch(term);
  if (!needle) return false;
  return ` ${haystackNormalised} `.includes(` ${needle} `);
}

function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Case-sensitive whole-word match, for skill names that collide with ordinary
 * words: "Go" the language versus "go" the verb, "R" the language versus any
 * stray letter.
 */
export function hasCaseSensitiveWord(haystack: string, word: string): boolean {
  const pattern = new RegExp(`(^|[^A-Za-z0-9+#])${escapeRegExp(word)}([^A-Za-z0-9+#]|$)`);
  return pattern.test(haystack);
}

export function percent(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.round((part / whole) * 100);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function titleCase(input: string): string {
  return input
    .split(" ")
    .map((w) => (w.length > 2 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}
