/**
 * Short, human-written explanations of why each kind of issue costs interviews.
 * Static text, keyed by category, so the report never calls a model to explain
 * something we can explain once and well.
 */

export type IssueCategory =
  | "weakOpener"
  | "noResult"
  | "vagueScope"
  | "missingKeyword"
  | "missingSection"
  | "formatting"
  | "length"
  | "generic";

export const WHY: Record<IssueCategory, string> = {
  weakOpener:
    "A recruiter reads the first two words of a bullet. \"Responsible for\" says what you were allowed to do; it does not say what you did.",
  noResult:
    "Without a number the reader cannot tell whether the work was small or large, so they assume small. One figure is usually enough.",
  vagueScope:
    "Naming the system, the team size or the volume is what makes a line credible. \"Databases\" could be anything from a spreadsheet to a warehouse.",
  missingKeyword:
    "An applicant tracking system filters on the words in the posting. If the word is not in your CV, the CV is not in the shortlist, however well you can do the job.",
  missingSection:
    "A parser files your text by section heading. Without the heading it expects, that content may never be read at all.",
  formatting:
    "A parser that cannot find your email, your dates or your bullets has nothing to put in the fields the recruiter sees.",
  length:
    "Under a page reads as thin and over two pages reads as unfocused. Both cost the same second of attention, and that second is the whole decision.",
  generic:
    "This is the change that turns a description of the job into evidence that you did the work.",
};

const DUTY_OPENER = /^(responsible for|worked (with|on)|helped|assisted|involved|participated|duties|tasked|in charge of)/i;

/** Which explanation fits this line. Order matters: the first true answer wins. */
export function categoriseLine(line: string): IssueCategory {
  const body = line.replace(/^\s*(?:[-•*·–—]|\d{1,2}[.)])\s+/, "").trim();
  if (DUTY_OPENER.test(body)) return "weakOpener";
  if (!/\d/.test(body)) return "noResult";
  if (body.split(/\s+/).length < 6) return "vagueScope";
  return "generic";
}

export function whyFor(category: IssueCategory): string {
  return WHY[category];
}
