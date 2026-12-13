import { scoreLocally } from "./score";
import { getBulletLines, isBulletLine, isQuantified, stripBulletMarker } from "./text";

/**
 * The sample CV and the sample job posting are fictional, and every number the
 * sample shows is computed from them by the same scoring code the real report
 * uses. Nothing here is typed by hand: if the scorer changes, the sample
 * changes with it, and a test asserts that this file and the scorer agree.
 */

export const SAMPLE_CV = `Alex Doe
Data Analyst
alex.doe@example.com | +44 7700 900123
linkedin.com/in/alexdoe-sample

SUMMARY
Analyst with two years of reporting work in a small retail group, moving from
manual spreadsheets towards scripted analysis.

SKILLS
Python, Excel, pandas, Git

EXPERIENCE
Data Analyst, Northfield Retail — 2023 to Present
- Responsible for data analysis tasks
- Worked with databases
- Cut report time by 40% with a Python script
- Built weekly sales dashboards for three regional managers

EDUCATION
BSc Statistics, Northfield University, 2023
`;

export const SAMPLE_JOB = `Data Analyst

We are looking for a data analyst to join our commercial team. You will turn
transaction data into decisions the buying team can act on.

Responsibilities
- Write complex SQL against our warehouse and keep the queries documented
- Build and maintain dashboards in Tableau for commercial stakeholders
- Design and read A/B tests on pricing and promotion changes
- Automate recurring reporting so the team stops rebuilding spreadsheets
- Present findings to non-technical colleagues in writing and in person

Requirements
- 1-3 years in an analytics role, or a strong quantitative degree
- Fluent SQL and confident Excel; Python or R is a plus
- Experience with a BI tool such as Tableau or Power BI
- Clear written communication and comfortable presenting
- Attention to detail and a habit of checking your own numbers
`;

export type LineTone = "good" | "warn" | "bad";

export interface SampleLine {
  text: string;
  tone: LineTone;
  note: string;
}

export interface SampleData {
  cvText: string;
  jobText: string;
  jobTitle: string;
  score: number;
  band: string;
  headline: string;
  subscores: { key: string; label: string; score: number; weight: number }[];
  weakLines: SampleLine[];
  measurableLine: string;
  missingKeywords: string[];
  opportunities: number;
  roleTitle: string;
  coverage: number;
}

const DUTY_OPENER = /^(responsible for|worked with|helped|assisted|involved|participated|duties)/i;

function toneFor(line: string): LineTone {
  const body = stripBulletMarker(line);
  const hasNumber = isQuantified(body);
  const duty = DUTY_OPENER.test(body);
  if (hasNumber && !duty) return "good";
  if (duty && !hasNumber) return "bad";
  return "warn";
}

/** The note says what is actually wrong with this line, not a fixed string per tone. */
function noteFor(line: string): string {
  const body = stripBulletMarker(line);
  const hasNumber = isQuantified(body);
  const duty = DUTY_OPENER.test(body);
  if (duty && !hasNumber) return "Describes a duty, not a result";
  if (duty && hasNumber) return "Has a number, but opens with a duty phrase";
  if (!hasNumber) return "Names an action, but no number to prove it";
  return "Action and a number";
}

function build(): SampleData {
  const local = scoreLocally({
    cvText: SAMPLE_CV,
    jobTitle: "Data Analyst",
    jobText: SAMPLE_JOB,
  });

  const bullets = getBulletLines(SAMPLE_CV);
  const marked: SampleLine[] = bullets.map((line) => {
    const tone = toneFor(line);
    return { text: line, tone, note: noteFor(line) };
  });

  const weakLines = marked.filter((line) => line.tone !== "good");
  const measurable = marked.find((line) => line.tone === "good");
  // Show the gaps a reader would recognise: named in this posting first, then
  // core to the role, then alphabetical.
  const ranked = [...local.keywords.missing].sort((a, b) => {
    const aNamed = a.source === "both" || a.source === "job" ? 1 : 0;
    const bNamed = b.source === "both" || b.source === "job" ? 1 : 0;
    if (aNamed !== bNamed) return bNamed - aNamed;
    if (a.required !== b.required) return a.required ? -1 : 1;
    return a.label.localeCompare(b.label);
  });
  const missingKeywords = ranked.slice(0, 3).map((hit) => hit.label);

  return {
    cvText: SAMPLE_CV,
    jobText: SAMPLE_JOB,
    jobTitle: "Data Analyst",
    score: local.scores.overall,
    band: local.scores.band,
    headline: local.scores.headline,
    subscores: local.scores.subscores.map((sub) => ({
      key: sub.key,
      label: sub.label,
      score: sub.score,
      weight: sub.weight,
    })),
    weakLines,
    measurableLine: measurable?.text ?? "",
    missingKeywords,
    opportunities: weakLines.length + missingKeywords.length,
    roleTitle: local.benchmark.roleTitle,
    coverage: local.keywords.coverage,
  };
}

/** Computed once at import time, from the real scorer. Never hand-edited. */
export const SAMPLE: SampleData = build();

export function sampleBulletLines(): string[] {
  return SAMPLE_CV.split("\n").filter(isBulletLine);
}
