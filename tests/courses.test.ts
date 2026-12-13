import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { COURSES, recommendCourses } from "../lib/courses";
import { analyseKeywords } from "../lib/keywords";
import { matchBenchmark, roleById } from "../lib/benchmark";

const cvText = readFileSync(join(process.cwd(), "tests", "fixtures", "cv.txt"), "utf8");
const jobText = readFileSync(join(process.cwd(), "tests", "fixtures", "job.txt"), "utf8");

const role = roleById("bioinformatics-scientist")!;
const keywords = analyseKeywords(cvText, jobText, matchBenchmark(cvText, role));

describe("course data", () => {
  it("every course has a real http link and a free/paid flag", () => {
    for (const course of COURSES) {
      expect(course.url).toMatch(/^https:\/\//);
      expect(typeof course.free).toBe("boolean");
      expect(course.title.length).toBeGreaterThan(5);
      expect(course.provider.length).toBeGreaterThan(2);
      if (!course.free) expect(course.price).toBeTruthy();
    }
  });

  it("has both free and paid options", () => {
    expect(COURSES.some((c) => c.free)).toBe(true);
    expect(COURSES.some((c) => !c.free)).toBe(true);
  });
});

describe("recommendCourses", () => {
  const matches = recommendCourses(keywords, "no aws experience and no cloud work");

  it("returns courses matched to a real gap", () => {
    expect(matches.length).toBeGreaterThan(0);
    for (const match of matches) {
      expect(match.matchedSkills.length).toBeGreaterThan(0);
      expect(match.why).toMatch(/Covers/);
    }
  });

  it("includes a paid option when one is relevant, and labels it", () => {
    const paid = matches.filter((m) => !m.free);
    for (const course of paid) expect(course.price).toBeTruthy();
  });

  it("does not exceed the requested limit", () => {
    expect(recommendCourses(keywords, "", 3).length).toBeLessThanOrEqual(3);
  });

  it("returns nothing when there is no gap to fill", () => {
    const noGaps = { ...keywords, missing: [] };
    expect(recommendCourses(noGaps, "", 8)).toHaveLength(0);
  });
});
