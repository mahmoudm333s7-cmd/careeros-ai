import { isBulletLine, isQuantified, startsWithActionVerb, stripBulletMarker } from "./text";

/**
 * Rule-based rewrite suggestions, for the lines the model did not touch.
 *
 * Every diagnosis in the report has to come with something the user can paste,
 * so a line flagged by the counting rules gets a suggestion from these rules,
 * labelled Counted rather than AI. The rules are deliberately conservative: they
 * replace a weak opening with a verb, keep the user's own words, and say plainly
 * where a number is still missing instead of inventing one.
 */

const WEAK_OPENERS: { pattern: RegExp; verb: string }[] = [
  { pattern: /^(?:was\s+)?responsible\s+for\s+/i, verb: "Owned" },
  { pattern: /^(?:was\s+)?tasked\s+with\s+/i, verb: "Delivered" },
  { pattern: /^duties\s+included\s+/i, verb: "Delivered" },
  { pattern: /^worked\s+(?:with|on)\s+/i, verb: "Built with" },
  { pattern: /^helped\s+(?:to\s+)?/i, verb: "Contributed to" },
  { pattern: /^assisted\s+(?:with|in)\s+/i, verb: "Contributed to" },
  { pattern: /^involved\s+in\s+/i, verb: "Delivered" },
  { pattern: /^participated\s+in\s+/i, verb: "Contributed to" },
  { pattern: /^supported\s+/i, verb: "Supported" },
  { pattern: /^handled\s+/i, verb: "Ran" },
  { pattern: /^managed\s+/i, verb: "Managed" },
];

const VERB_HINTS: { pattern: RegExp; verb: string }[] = [
  { pattern: /\banalys|\banalyz|\bdata\b/i, verb: "Analysed" },
  { pattern: /\breport|\bdashboard|\bvisual/i, verb: "Produced" },
  { pattern: /\bdatabase|\bquery|\bsql\b/i, verb: "Queried" },
  { pattern: /\btest|\bqa\b|\bbug/i, verb: "Tested" },
  { pattern: /\bcode|\bscript|\bapplication|\bapp\b/i, verb: "Built" },
  { pattern: /\bteam|\bjunior|\bintern/i, verb: "Led" },
  { pattern: /\bdesign|\binterface|\bui\b/i, verb: "Designed" },
  { pattern: /\bcustomer|\bclient|\bstakeholder/i, verb: "Worked with" },
  { pattern: /\bprocess|\bworkflow|\bpipeline/i, verb: "Automated" },
  { pattern: /\bdocument|\breport writing/i, verb: "Documented" },
];

export interface LineSuggestion {
  after: string;
  why: string;
  kind: "counted";
  missingNumber: boolean;
}

function capitalise(input: string): string {
  if (!input) return input;
  return input[0].toUpperCase() + input.slice(1);
}

function lowerFirst(input: string): string {
  if (!input) return input;
  if (/^[A-Z]{2,}/.test(input)) return input;
  return input[0].toLowerCase() + input.slice(1);
}

function pickVerb(text: string): string {
  for (const hint of VERB_HINTS) {
    if (hint.pattern.test(text)) return hint.verb;
  }
  return "Delivered";
}

/**
 * Returns a pasteable rewrite for a flagged line, or null when the line is
 * already carrying both a number and a strong verb.
 */
const EXTRA_VERBS = new Set([
  "wrote", "ran", "led", "built", "made", "took", "gave", "kept", "sold", "grew", "cut", "set",
  "drew", "found", "held", "brought", "sent", "taught", "spoke", "began", "chose",
]);

/** A line that already opens with a doing-word, even one the scoring list misses. */
function opensWithVerb(text: string): boolean {
  const first = text.trim().split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, "") ?? "";
  if (!first) return false;
  if (EXTRA_VERBS.has(first)) return true;
  return /^[a-z]{3,}ed$/.test(first);
}

export function suggestLine(line: string): LineSuggestion | null {
  if (!isBulletLine(line)) return null;
  const body = stripBulletMarker(line).trim();
  if (!body) return null;

  const hasNumber = isQuantified(body);
  const hasVerb = startsWithActionVerb(body);
  if (hasNumber && hasVerb) return null;

  let rest = body;
  let weakOpener = false;
  for (const opener of WEAK_OPENERS) {
    if (opener.pattern.test(rest)) {
      rest = rest.replace(opener.pattern, "");
      weakOpener = true;
      break;
    }
  }

  const verbLed = (hasVerb || opensWithVerb(rest)) && !weakOpener;
  const verb = verbLed ? "" : pickVerb(rest);
  const core = rest.replace(/[.\s]+$/, "");
  const rebuilt = verb ? `${verb} ${lowerFirst(core)}` : capitalise(core);
  const after = hasNumber
    ? `${rebuilt}.`
    : `${rebuilt}. Add the scale and result, e.g. "across [N] projects, cutting [what] by [N]%".`;

  const why = weakOpener
    ? "Opens with a phrase that describes a duty. This leads with the action instead."
    : hasNumber
      ? "Keeps your number and puts the action first."
      : "Names the action; the placeholder is where a number turns it into evidence.";

  return { after, why, kind: "counted", missingNumber: !hasNumber };
}
