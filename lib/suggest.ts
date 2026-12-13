import { isBulletLine, isQuantified, startsWithActionVerb, stripBulletMarker } from "./text";

/**
 * Rule-based rewrite suggestions, for the lines the model did not touch.
 *
 * Every diagnosis in the report has to come with something the user can paste,
 * so a line flagged by the counting rules gets a suggestion from these rules,
 * labelled Counted rather than AI.
 *
 * The rules only do things that are grammatical by construction:
 *  - an opener that is not a verb ("Responsible for ...") is removed;
 *  - a gerund after such an opener becomes the past tense ("maintaining the
 *    pipeline" -> "Maintained the pipeline");
 *  - a bare noun phrase gets a neutral verb that fits it ("Owned weekly reviews",
 *    "Supported the team with reporting");
 *  - a line that already opens with a real verb is left alone and only gets the
 *    missing number pointed out.
 * No verb is ever stacked on another verb, and no number is ever invented.
 */

/** Openers that describe a duty instead of doing something. Real verbs are not here. */
const WEAK_OPENERS: RegExp[] = [
  /^(?:was\s+)?responsible\s+for\s+/i,
  /^(?:was\s+)?tasked\s+with\s+/i,
  /^duties\s+included\s+/i,
  /^involved\s+in\s+/i,
  /^participated\s+in\s+/i,
  /^assisted\s+(?:with|in)\s+/i,
  /^helped\s+(?:to\s+|with\s+)?/i,
  /^part\s+of\s+the\s+team\s+that\s+/i,
  /^in\s+charge\s+of\s+/i,
];

const GERUND_TO_PAST: Record<string, string> = {
  building: "Built", writing: "Wrote", running: "Ran", leading: "Led", making: "Made",
  taking: "Took", giving: "Gave", setting: "Set", cutting: "Cut", holding: "Held",
  finding: "Found", bringing: "Brought", sending: "Sent", teaching: "Taught",
  speaking: "Spoke", choosing: "Chose", beginning: "Began", drawing: "Drew",
  growing: "Grew", keeping: "Kept", selling: "Sold", meeting: "Met", winning: "Won",
  losing: "Lost", spending: "Spent", driving: "Drove", training: "Trained",
  testing: "Tested", managing: "Managed", analysing: "Analysed", analyzing: "Analyzed",
  handling: "Handled", reviewing: "Reviewed", supporting: "Supported", cleaning: "Cleaned",
  reporting: "Reported", processing: "Processed", preparing: "Prepared", planning: "Planned",
  organising: "Organised", organizing: "Organized", coordinating: "Coordinated",
  maintaining: "Maintained", designing: "Designed", developing: "Developed",
  creating: "Created", improving: "Improved", reducing: "Reduced", increasing: "Increased",
  automating: "Automated", documenting: "Documented", presenting: "Presented",
  publishing: "Published", delivering: "Delivered", ensuring: "Ensured",
  assisting: "Assisted", helping: "Helped", coding: "Coded", teaching_: "",
  teachingassistant: "Assisted", modelling: "Modelled", modeling: "Modeled",
  implementing: "Implemented", migrating: "Migrated", scaling: "Scaled",
};

const PAST_TENSE = /^[a-z]{3,}ed$/;
const EXTRA_VERBS = new Set([
  "wrote", "ran", "led", "built", "made", "took", "gave", "kept", "sold", "grew", "cut", "set",
  "drew", "found", "held", "brought", "sent", "taught", "spoke", "began", "chose", "met", "won",
  "lost", "spent", "drove", "worked", "supported", "handled", "managed", "helped", "ran",
]);

const PEOPLE = /\b(team|teams|colleague|colleagues|manager|client|clients|customer|customers|stakeholder|stakeholders|junior|intern|interns|analyst|analysts|student|students|staff)\b/i;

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

function isGerund(word: string): boolean {
  return /^[a-z]{4,}ing$/.test(word);
}

function gerundToPast(word: string): string {
  const mapped = GERUND_TO_PAST[word];
  if (mapped) return mapped;
  const stem = word.slice(0, -3);
  if (/[^aeiou][aeiou][^aeiouwxy]$/.test(stem)) return `${capitalise(stem)}${stem.slice(-1)}ed`;
  return `${capitalise(stem)}ed`;
}

function opensWithVerb(text: string): boolean {
  const first = text.trim().split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, "") ?? "";
  if (!first) return false;
  return EXTRA_VERBS.has(first) || PAST_TENSE.test(first);
}

/**
 * Returns a pasteable rewrite for a flagged line, or null when the line already
 * carries both a number and a strong verb.
 */
export function suggestLine(line: string): LineSuggestion | null {
  if (!isBulletLine(line)) return null;
  const body = stripBulletMarker(line).trim();
  if (!body) return null;

  const hasNumber = isQuantified(body);
  const bodyOpensWithVerb = startsWithActionVerb(body) || opensWithVerb(body);
  if (hasNumber && bodyOpensWithVerb) return null;

  let rest = body.replace(/[.\s]+$/, "");
  let weakOpener = false;
  for (const pattern of WEAK_OPENERS) {
    if (pattern.test(rest)) {
      rest = rest.replace(pattern, "").trim();
      weakOpener = true;
      break;
    }
  }

  const firstWord = rest.split(/\s+/)[0]?.toLowerCase() ?? "";
  // Judge the verb on what is left once the opener is gone: "Assisted with data
  // cleaning" is not a verb phrase after "assisted with" is removed.
  const restOpensWithVerb = startsWithActionVerb(rest) || opensWithVerb(rest);
  let rebuilt: string;

  if (weakOpener && isGerund(firstWord)) {
    // "maintaining the pipeline" -> "Maintained the pipeline"
    const remainder = rest.split(/\s+/).slice(1).join(" ");
    rebuilt = `${gerundToPast(firstWord)}${remainder ? ` ${remainder}` : ""}`;
  } else if (weakOpener && !restOpensWithVerb && !isGerund(firstWord)) {
    // A bare noun phrase: "weekly reviews" -> "Owned weekly reviews",
    // "the team with reporting" -> "Supported the team with reporting".
    const verb = PEOPLE.test(rest) ? "Supported" : "Owned";
    rebuilt = `${verb} ${lowerFirst(rest)}`;
  } else {
    rebuilt = capitalise(rest);
  }

  const sentence = /[.!?]$/.test(rebuilt) ? rebuilt : `${rebuilt}.`;
  const after = hasNumber
    ? sentence
    : `${sentence} Add the number that proves it: e.g. "across [N] projects, cutting [what] by [N]%".`;

  const why = weakOpener
    ? "Opened with a phrase that describes a duty. This leads with what you actually did."
    : hasNumber
      ? "Keeps your number and puts the action first."
      : "The line is fine; it only needs a number to become evidence.";

  return { after, why, kind: "counted", missingNumber: !hasNumber };
}
