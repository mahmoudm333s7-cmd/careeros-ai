import type { CVFacts, SectionKey } from "./facts";
import { SECTION_LABELS } from "./facts";
import type { KeywordReport, SubScore, SubScoreKey } from "./types";
import { clamp, percent } from "./text";

export const WEIGHTS: Record<SubScoreKey, number> = {
  keywordMatch: 30,
  sections: 20,
  achievements: 20,
  formatting: 15,
  length: 15,
};

export const WEIGHT_EXPLANATIONS: Record<SubScoreKey, string> = {
  keywordMatch:
    "How much of what this job asks for actually appears in your CV. Weighted: a core skill for the role counts 3, a secondary skill 2, a term that only appears in this posting 1.",
  sections:
    "Whether the sections an applicant tracking system looks for are present and findable: experience, education, skills, and a summary.",
  achievements:
    "The share of your bullets that carry a number and start with a strong verb. Recruiters read outcomes, not duties.",
  formatting:
    "Contact details, dates, bullet length, voice, and the things that make a parser or a skimmer stumble.",
  length:
    "Word count and bullet density against the 1-2 page range that recruiters actually read.",
};

const SECTION_WEIGHTS: Record<"experience" | "education" | "skills" | "summary", number> = {
  experience: 35,
  education: 20,
  skills: 30,
  summary: 15,
};

const BANDS: { min: number; label: string }[] = [
  { min: 85, label: "Strong match" },
  { min: 70, label: "Promising, needs tightening" },
  { min: 55, label: "Borderline" },
  { min: 40, label: "Weak match" },
  { min: 0, label: "Off target" },
];

export function bandFor(score: number): string {
  return BANDS.find((b) => score >= b.min)?.label ?? "Off target";
}

function keywordSubscore(keywords: KeywordReport): SubScore {
  const missingCore = keywords.missing.filter((k) => k.required);
  const details: string[] = [];
  details.push(
    `${keywords.matched.length} of ${keywords.matched.length + keywords.missing.length} tracked terms appear in your CV (weighted coverage ${keywords.coverage}%).`,
  );
  if (missingCore.length) {
    details.push(`Missing core skills for this role: ${missingCore.map((k) => k.label).join(", ")}.`);
  }
  const missingOther = keywords.missing.filter((k) => !k.required).slice(0, 8);
  if (missingOther.length) {
    details.push(`Also asked for and absent: ${missingOther.map((k) => k.label).join(", ")}.`);
  }
  return {
    key: "keywordMatch",
    label: "Keyword match",
    score: keywords.coverage,
    weight: WEIGHTS.keywordMatch,
    reason:
      keywords.missing.length === 0
        ? `Every one of the ${keywords.matched.length} tracked terms from this posting and the ${keywords.benchmarkCoverage}% role benchmark is present.`
        : `${keywords.missing.length} of the ${keywords.matched.length + keywords.missing.length} terms this job asks for are missing, including ${missingCore.length ? `${missingCore.length} core skill${missingCore.length === 1 ? "" : "s"}` : "secondary skills"}.`,
    details,
    fix: keywords.missing.length
      ? `Add ${keywords.missing
          .slice(0, 6)
          .map((k) => k.label)
          .join(", ")} to your Skills section, using the posting's own wording, and name one place you used each.`
      : "Nothing to add: every tracked term is already there.",
  };
}

function sectionsSubscore(facts: CVFacts): SubScore {
  const present = (Object.keys(SECTION_WEIGHTS) as (keyof typeof SECTION_WEIGHTS)[]).filter(
    (key) => facts.sections[key as SectionKey],
  );
  const score = present.reduce((sum, key) => sum + SECTION_WEIGHTS[key], 0);
  const missing = (Object.keys(SECTION_WEIGHTS) as (keyof typeof SECTION_WEIGHTS)[]).filter(
    (key) => !facts.sections[key as SectionKey],
  );
  const details = [
    `Found: ${present.length ? present.map((k) => SECTION_LABELS[k as SectionKey]).join(", ") : "none of the four core sections"}.`,
  ];
  if (missing.length) {
    details.push(`Not found: ${missing.map((k) => SECTION_LABELS[k as SectionKey]).join(", ")}.`);
  }
  if (facts.sections.projects) details.push("A projects section is present, which helps when experience is thin.");
  if (facts.sections.publications) details.push("A publications section is present.");
  return {
    key: "sections",
    label: "Section completeness",
    score: clamp(score, 0, 100),
    weight: WEIGHTS.sections,
    reason: missing.length
      ? `${present.length} of 4 core sections found; ${missing.map((k) => SECTION_LABELS[k as SectionKey].toLowerCase()).join(" and ")} ${missing.length === 1 ? "is" : "are"} missing.`
      : "All four core sections (experience, education, skills, summary) are present and findable.",
    details,
    fix: missing.length
      ? `Add a section headed "${SECTION_LABELS[missing[0] as SectionKey]}" near the top, with 2-3 bullets under it.`
      : "Nothing to add: all four core sections are present.",
  };
}

function achievementsSubscore(facts: CVFacts): SubScore {
  const quantifiedRatio = facts.bulletCount ? facts.quantifiedBullets / facts.bulletCount : 0;
  const verbRatio = facts.bulletCount ? facts.actionVerbBullets / facts.bulletCount : 0;
  const quantTarget = 0.45;
  const verbTarget = 0.6;
  const score = Math.round(
    100 * (0.65 * Math.min(1, quantifiedRatio / quantTarget) + 0.35 * Math.min(1, verbRatio / verbTarget)),
  );
  const details = [
    `${facts.quantifiedBullets} of ${facts.bulletCount} bullets carry a number (${percent(facts.quantifiedBullets, facts.bulletCount)}%, target 45%).`,
    `${facts.actionVerbBullets} of ${facts.bulletCount} bullets open with an action verb (${percent(facts.actionVerbBullets, facts.bulletCount)}%, target 60%).`,
  ];
  if (facts.bulletCount < 5) details.push("There are very few bullets to judge; add one or two per role at minimum.");
  return {
    key: "achievements",
    label: "Quantified achievements",
    score: clamp(score, 0, 100),
    weight: WEIGHTS.achievements,
    reason:
      facts.bulletCount === 0
        ? "No bullet points were found, so there are no measurable achievements to score."
        : `${facts.quantifiedBullets} of ${facts.bulletCount} bullets are quantified and ${facts.actionVerbBullets} open with an action verb.`,
    details,
    fix:
      facts.bulletCount === 0
        ? "Turn your duties into 4-6 bullets, each starting with a verb and carrying one number."
        : `Rewrite ${Math.max(1, Math.ceil(facts.bulletCount * 0.45) - facts.quantifiedBullets)} of your bullets to open with a verb and carry a number: team size, volume, time saved or percentage.`,
  };
}

function formattingSubscore(facts: CVFacts): SubScore {
  const deductions: { points: number; text: string }[] = [];
  if (!facts.hasEmail) deductions.push({ points: 12, text: "No email address found." });
  if (!facts.hasPhone) deductions.push({ points: 8, text: "No phone number found." });
  if (!facts.hasLinkedIn && !facts.hasGitHub && !facts.hasPortfolioLink) {
    deductions.push({ points: 6, text: "No LinkedIn, GitHub or portfolio link." });
  }
  if (facts.bulletCount < 5) deductions.push({ points: 8, text: `Only ${facts.bulletCount} bullet point${facts.bulletCount === 1 ? "" : "s"} found.` });
  if (facts.longBullets > 0) {
    deductions.push({
      points: 4 + 2 * Math.min(facts.longBullets, 3),
      text: `${facts.longBullets} bullet${facts.longBullets === 1 ? "" : "s"} run past 40 words (longest ${facts.maxBulletWords}).`,
    });
  }
  if (facts.avgBulletWords > 30) {
    deductions.push({ points: 6, text: `Bullets average ${facts.avgBulletWords} words; 15-25 reads best.` });
  }
  if (facts.dateRangeCount === 0) {
    deductions.push({ points: 6, text: "No date ranges found, so a parser cannot build a timeline." });
  }
  if (facts.firstPersonCount > 3) {
    deductions.push({ points: 5, text: `${facts.firstPersonCount} first-person words (I, me, my); CVs drop them.` });
  }
  if (facts.allCapsLineCount > 3) {
    deductions.push({ points: 3, text: `${facts.allCapsLineCount} lines in ALL CAPS.` });
  }

  const total = deductions.reduce((sum, d) => sum + d.points, 0);
  const details = deductions.length
    ? deductions.map((d) => `-${d.points}: ${d.text}`)
    : ["No formatting problems found: contact details, dates, bullet length and voice all look clean."];
  return {
    key: "formatting",
    label: "Formatting and parseability",
    score: clamp(100 - total, 0, 100),
    weight: WEIGHTS.formatting,
    reason: deductions.length
      ? `${deductions.length} issue${deductions.length === 1 ? "" : "s"} cost ${total} points, the biggest being ${deductions.sort((a, b) => b.points - a.points)[0].text.toLowerCase()}`
      : "Nothing in the layout, contact block, dates or bullet length is fighting the parser.",
    details,
    fix: deductions.length
      ? `Fix, in this order: ${[...deductions]
          .sort((a, b) => b.points - a.points)
          .slice(0, 3)
          .map((d) => d.text.replace(/\.$/, "").toLowerCase())
          .join("; ")}.`
      : "Nothing to fix here.",
  };
}

function lengthSubscore(facts: CVFacts): SubScore {
  const w = facts.wordCount;
  let score: number;
  if (w < 120) score = 20;
  else if (w < 250) score = 45;
  else if (w < 350) score = 70;
  else if (w <= 800) score = 100 - Math.round(((w - 350) / 450) * 6);
  else if (w <= 1100) score = 85;
  else if (w <= 1500) score = 70;
  else score = 55;

  const dense = facts.avgBulletWords > 34;
  if (dense) score -= 5;

  const details = [
    `${w} words across ${facts.bulletCount} bullets.`,
    `Bullets average ${facts.avgBulletWords} words; the longest is ${facts.maxBulletWords}.`,
  ];
  if (w < 350) details.push("Short enough that a recruiter may not find enough evidence.");
  if (w > 800) details.push("Long enough that a recruiter will skim and skip.");
  if (dense) details.push("Bullets are dense; splitting them would raise the odds they get read.");

  return {
    key: "length",
    label: "Length and density",
    score: clamp(score, 0, 100),
    weight: WEIGHTS.length,
    reason:
      w >= 350 && w <= 800 && !dense
        ? `${w} words and ${facts.bulletCount} bullets sit in the 1-2 page range, at ${facts.avgBulletWords} words per bullet.`
        : `${w} words at ${facts.avgBulletWords} words per bullet is ${w < 350 ? "shorter than" : "outside"} the 350-800 word sweet spot.`,
    details,
    fix:
      w < 350
        ? `Add ${Math.max(1, Math.ceil((350 - w) / 25))} more bullets: one per project, with the tool, the scale and the result.`
        : dense
          ? `Split any bullet over 30 words into two: the action, then the result. Aim for 15-25 words.`
          : w > 800
            ? "Cut the oldest roles to one line each and keep the last three roles detailed."
            : "Nothing to change: length is in range.",
  };
}

export interface ScoreReport {
  overall: number;
  band: string;
  subscores: SubScore[];
  headline: string;
}

export function computeScores(facts: CVFacts, keywords: KeywordReport): ScoreReport {
  const subscores = [
    keywordSubscore(keywords),
    sectionsSubscore(facts),
    achievementsSubscore(facts),
    formattingSubscore(facts),
    lengthSubscore(facts),
  ];

  const weighted = subscores.reduce((sum, s) => sum + s.score * s.weight, 0);
  const overall = Math.round(weighted / 100);
  const weakest = [...subscores].sort((a, b) => a.score - b.score)[0];

  return {
    overall,
    band: bandFor(overall),
    subscores,
    headline: `The weakest link is ${weakest.label.toLowerCase()} at ${weakest.score}/100.`,
  };
}
