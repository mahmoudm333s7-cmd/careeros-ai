import rolesData from "@/data/roles.json";
import type { BenchmarkReport, BenchmarkSkill } from "./types";
import { findTermIds, termById } from "./keywords";
import { normaliseForMatch, percent } from "./text";

export interface Role {
  id: string;
  title: string;
  aliases: string[];
  coreSkills: string[];
  niceToHave: string[];
  phrases: string[];
}

const DATA = rolesData as { roles: Role[]; lastReviewed: string };

export const ROLES: Role[] = DATA.roles;
export const BENCHMARK_REVIEWED: string = DATA.lastReviewed;

export type MatchSource = "selection" | "job-title" | "job-text" | "fallback";

export function roleById(id: string): Role | undefined {
  return ROLES.find((r) => r.id === id);
}

function titleScore(role: Role, jobTitleNormalised: string): number {
  if (!jobTitleNormalised) return 0;
  const needles = [role.title, ...role.aliases].map(normaliseForMatch).filter(Boolean);
  let best = 0;
  for (const needle of needles) {
    if (jobTitleNormalised === needle) best = Math.max(best, 100);
    else if (jobTitleNormalised.includes(needle)) best = Math.max(best, 60 + needle.length);
    else if (needle.includes(jobTitleNormalised) && jobTitleNormalised.length > 4) best = Math.max(best, 40);
  }
  return best;
}

/**
 * Pick the role benchmark to compare against. An explicit selection wins, then
 * the job title, then the job description text, then the closest role by term
 * overlap, flagged as inferred so the UI can say so.
 */
export function pickRole(
  jobTitle: string,
  jobText: string,
  requestedRoleId?: string | null,
): { role: Role; matchedFrom: MatchSource } {
  if (requestedRoleId) {
    const chosen = roleById(requestedRoleId);
    if (chosen) return { role: chosen, matchedFrom: "selection" };
  }

  const normalisedTitle = normaliseForMatch(jobTitle);
  const byTitle = ROLES.map((role) => ({ role, score: titleScore(role, normalisedTitle) })).sort(
    (a, b) => b.score - a.score,
  );
  if (byTitle[0] && byTitle[0].score >= 60) return { role: byTitle[0].role, matchedFrom: "job-title" };

  const normalisedJob = normaliseForMatch(jobText);
  const byText = ROLES.map((role) => {
    const needles = [role.title, ...role.aliases].map(normaliseForMatch).filter(Boolean);
    const hits = needles.filter((n) => normalisedJob.includes(n)).length;
    return { role, score: hits };
  }).sort((a, b) => b.score - a.score);
  if (byText[0] && byText[0].score > 0) return { role: byText[0].role, matchedFrom: "job-text" };

  const jobTerms = findTermIds(jobText);
  const byOverlap = ROLES.map((role) => {
    const all = [...role.coreSkills, ...role.niceToHave];
    const overlap = all.filter((id) => jobTerms.has(id)).length;
    return { role, score: overlap };
  }).sort((a, b) => b.score - a.score);

  return { role: byOverlap[0]?.role ?? ROLES[0], matchedFrom: "fallback" };
}

export function matchBenchmark(cvText: string, role: Role, matchedFrom: MatchSource = "selection"): BenchmarkReport {
  const cvTerms = findTermIds(cvText);
  const skills: BenchmarkSkill[] = [
    ...role.coreSkills.map((id) => ({ id, required: true })),
    ...role.niceToHave.map((id) => ({ id, required: false })),
  ].map(({ id, required }) => ({
    id,
    label: termById(id)?.label ?? id,
    present: cvTerms.has(id),
    required,
    weight: required ? 3 : 2,
  }));

  const total = skills.reduce((s, k) => s + k.weight, 0);
  const matched = skills.filter((k) => k.present).reduce((s, k) => s + k.weight, 0);

  return {
    roleId: role.id,
    roleTitle: role.title,
    matchedFrom,
    coverage: percent(matched, total),
    skills,
  };
}
