import coursesData from "@/data/courses.json";
import type { CourseMatch, KeywordReport } from "./types";
import { findTermIds, termById } from "./keywords";

export interface Course {
  id: string;
  title: string;
  provider: string;
  url: string;
  free: boolean;
  price: string | null;
  hours: number | null;
  level: string;
  skills: string[];
}

const DATA = coursesData as { courses: Course[]; lastReviewed: string };

export const COURSES: Course[] = DATA.courses;
export const COURSES_REVIEWED: string = DATA.lastReviewed;

/**
 * Match courses to the gaps, not to the whole CV. Missing keywords carry their
 * weight from the scoring pass, so a course that fixes a core missing skill
 * outranks one that fixes a nice-to-have.
 */
export function recommendCourses(
  keywords: KeywordReport,
  aiGapText: string,
  limit = 8,
): CourseMatch[] {
  const gapWeights = new Map<string, number>();
  for (const hit of keywords.missing) {
    gapWeights.set(hit.id, (gapWeights.get(hit.id) ?? 0) + hit.weight * 2);
  }
  // Gaps the AI wrote about, if they name a skill we know.
  for (const id of findTermIds(aiGapText)) {
    if (gapWeights.has(id)) continue;
    const alreadyPresent = keywords.matched.some((m) => m.id === id);
    if (!alreadyPresent) gapWeights.set(id, 1);
  }
  if (gapWeights.size === 0) return [];

  // A single term that only appears in this one posting (weight 1 -> score 2)
  // is too thin a reason to send someone to a course, so the floor is a
  // secondary skill for the role or better.
  const MIN_COURSE_SCORE = 4;
  const scored = COURSES.map((course) => {
    const matched = course.skills.filter((skill) => gapWeights.has(skill));
    const score = matched.reduce((sum, skill) => sum + (gapWeights.get(skill) ?? 0), 0);
    return { course, matched, score };
  })
    .filter((row) => row.score >= MIN_COURSE_SCORE)
    .sort((a, b) => b.score - a.score || a.course.title.localeCompare(b.course.title));

  const picked: typeof scored = [];
  const used = new Set<string>();
  const take = (row: (typeof scored)[number] | undefined) => {
    if (!row || used.has(row.course.id) || picked.length >= limit) return;
    used.add(row.course.id);
    picked.push(row);
  };

  // Always include at least one paid option when one is relevant, so the list is
  // honest about both routes rather than only free ones.
  take(scored.find((row) => !row.course.free));
  for (const row of scored) take(row);

  return picked.map(({ course, matched }) => {
    const labels = matched.map((id) => termById(id)?.label ?? id);
    const freeCount = picked.filter((p) => p.course.free).length;
    void freeCount;
    return {
      id: course.id,
      title: course.title,
      provider: course.provider,
      url: course.url,
      free: course.free,
      price: course.price,
      hours: course.hours,
      level: course.level,
      matchedSkills: labels,
      why: `Covers ${labels.join(", ")} - ${matched.length === 1 ? "a skill" : "skills"} this role asks for that your CV does not show.`,
    };
  });
}
