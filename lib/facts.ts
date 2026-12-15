import {
  countAllCapsLines,
  countFirstPerson,
  countWords,
  getBulletLines,
  isQuantified,
  looksLikeHeading,
  splitLines,
  startsWithActionVerb,
} from "./text";

export type SectionKey =
  | "summary"
  | "experience"
  | "education"
  | "skills"
  | "projects"
  | "certifications"
  | "publications"
  | "languages";

export const SECTION_LABELS: Record<SectionKey, string> = {
  summary: "Summary / profile",
  experience: "Experience",
  education: "Education",
  skills: "Skills",
  projects: "Projects",
  certifications: "Certifications",
  publications: "Publications",
  languages: "Languages",
};

const SECTION_PATTERNS: Record<SectionKey, RegExp> = {
  summary: /^(professional\s+)?(summary|profile|objective|about( me)?|personal statement|career objective|الملخص|نبذة مهنية|الهدف المهني)(?=$|[^A-Za-z0-9])/i,
  experience: /^(work|professional|employment|relevant|research|industry)?\s*(experience|history|background|الخبرة|الخبرات|التاريخ المهني)(?=$|[^A-Za-z0-9])/i,
  education: /^(education|academic background|academics|qualifications|education & training|التعليم|المؤهلات)(?=$|[^A-Za-z0-9])/i,
  skills: /^(technical\s+)?(skills|competencies|expertise|technologies|tech stack|tools|core competencies|technical proficiencies|المهارات|الكفاءات)(?=$|[^A-Za-z0-9])/i,
  projects: /^(projects|personal projects|selected projects|portfolio|side projects)\b/i,
  certifications: /^(certifications?|licenses?|courses?|training|certificates?)\b/i,
  publications: /^(publications?|papers?|research output|conference papers?|preprints?|posters?)\b/i,
  languages: /^(languages|language skills)\b/i,
};

export interface CVFacts {
  wordCount: number;
  charCount: number;
  lineCount: number;
  bulletCount: number;
  quantifiedBullets: number;
  actionVerbBullets: number;
  longBullets: number;
  avgBulletWords: number;
  maxBulletWords: number;
  sections: Record<SectionKey, boolean>;
  sectionsFound: SectionKey[];
  sectionsMissing: SectionKey[];
  hasEmail: boolean;
  hasPhone: boolean;
  hasLinkedIn: boolean;
  hasGitHub: boolean;
  hasPortfolioLink: boolean;
  dateRangeCount: number;
  firstPersonCount: number;
  allCapsLineCount: number;
  headingCount: number;
  earliestYear: number | null;
  latestYear: number | null;
}

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const PHONE_RE = /(\+\d[\d\s().-]{7,}\d)|(\b0\d[\d\s().-]{7,}\d)/;
const DATE_RANGE_RE = /\b(19|20)\d{2}\b\s*(?:-|–|—|to)\s*(?:\b(19|20)\d{2}\b|present|current|now)/gi;
const YEAR_RE = /\b(19|20)\d{2}\b/g;

export function extractFacts(text: string): CVFacts {
  const lines = splitLines(text);
  const bullets = getBulletLines(text);
  const bulletWordCounts = bullets.map((b) => countWords(b));
  const wordCount = countWords(text);

  const sections = {} as Record<SectionKey, boolean>;
  (Object.keys(SECTION_PATTERNS) as SectionKey[]).forEach((key) => {
    sections[key] = lines.some((line) => looksLikeHeading(line) && SECTION_PATTERNS[key].test(line.trim()));
  });

  const sectionsFound = (Object.keys(sections) as SectionKey[]).filter((k) => sections[k]);
  const sectionsMissing = (Object.keys(sections) as SectionKey[]).filter((k) => !sections[k]);

  const dateRanges = text.match(DATE_RANGE_RE) ?? [];
  const years = (text.match(YEAR_RE) ?? []).map(Number).filter((y) => y >= 1950 && y <= 2100);

  const lower = text.toLowerCase();

  return {
    wordCount,
    charCount: text.length,
    lineCount: lines.filter((l) => l.trim().length > 0).length,
    bulletCount: bullets.length,
    quantifiedBullets: bullets.filter(isQuantified).length,
    actionVerbBullets: bullets.filter(startsWithActionVerb).length,
    longBullets: bulletWordCounts.filter((n) => n > 40).length,
    avgBulletWords: bulletWordCounts.length
      ? Math.round((bulletWordCounts.reduce((a, b) => a + b, 0) / bulletWordCounts.length) * 10) / 10
      : 0,
    maxBulletWords: bulletWordCounts.length ? Math.max(...bulletWordCounts) : 0,
    sections,
    sectionsFound,
    sectionsMissing,
    hasEmail: EMAIL_RE.test(text),
    hasPhone: PHONE_RE.test(text),
    hasLinkedIn: /linkedin\.com\//i.test(text),
    hasGitHub: /github\.com\//i.test(text),
    hasPortfolioLink: /(https?:\/\/|www\.)/i.test(text),
    dateRangeCount: dateRanges.length,
    firstPersonCount: countFirstPerson(text),
    allCapsLineCount: countAllCapsLines(text, looksLikeHeading),
    headingCount: lines.filter((l) => looksLikeHeading(l) && l.trim().length > 2).length,
    earliestYear: years.length ? Math.min(...years) : null,
    latestYear: years.length ? Math.max(...years) : null,
  };
}

export const CORE_SECTIONS: SectionKey[] = ["experience", "education", "skills", "summary"];
