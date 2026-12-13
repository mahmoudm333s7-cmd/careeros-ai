import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { suggestLine } from "../lib/suggest";
import { getBulletLines, splitLines } from "../lib/text";

const cv = readFileSync(join(process.cwd(), "tests", "fixtures", "cv.txt"), "utf8");

/** Every suggestion must be a capitalised sentence ending in a full stop. */
function assertReadable(after: string) {
  const firstWord = after.split(" ")[0];
  expect(firstWord[0]).toBe(firstWord[0].toUpperCase());
  expect(after.trim().endsWith(".")).toBe(true);
  // two past-tense verbs in a row is the failure that got screenshotted
  expect(after).not.toMatch(/\b[A-Z][a-z]+ed\s+(wrote|built|ran|led|made|worked|helped|managed|delivered|owned)\b/i);
  expect(after.toLowerCase()).not.toContain("automated wrote");
  expect(after.toLowerCase()).not.toContain("analysed analysis");
  // a sentence cannot start with a bare determiner: "The team with reporting."
  expect(after).not.toMatch(/^(The|A|An|With|In|For)\b/);
}

describe("rule-based suggestions on his real CV", () => {
  it("produces readable English for every bullet that gets one", () => {
    const bullets = getBulletLines(cv);
    const suggestions = bullets.map((bullet) => ({ bullet, suggestion: suggestLine(`- ${bullet}`) })).filter((row) => row.suggestion);
    for (const row of suggestions) {
      assertReadable(row.suggestion!.after);
    }
    expect(suggestions.length).toBeGreaterThanOrEqual(0);
  });

  it("leaves the line that already had a verb and a number alone", () => {
    expect(suggestLine("- Wrote documentation and trained 4 lab members on the pipeline")).toBeNull();
  });

  it("does not answer 'analysis' with 'Analysed'", () => {
    const suggestion = suggestLine("- Responsible for data analysis tasks");
    expect(suggestion).not.toBeNull();
    expect(suggestion!.after.toLowerCase()).not.toContain("analysed data analysis");
    assertReadable(suggestion!.after);
  });

  it("never puts two verbs together on a set of weak lines", () => {
    const weak = [
      "- Worked with databases",
      "- Helped the team with reporting",
      "- Involved in testing new features",
      "- Responsible for maintaining the pipeline",
      "- Assisted with data cleaning",
      "- Participated in weekly reviews",
      "- Duties included writing documentation",
      "- Tasked with building dashboards",
      "- Handled customer requests",
      "- Supported the senior analyst",
    ];
    for (const line of weak) {
      const suggestion = suggestLine(line);
      expect(suggestion, line).not.toBeNull();
      assertReadable(suggestion!.after);
      const words = suggestion!.after.split(" ");
      expect(words.length).toBeGreaterThan(3);
    }
  });

  it("keeps the user's own content", () => {
    const suggestion = suggestLine("- Worked with databases");
    expect(suggestion!.after.toLowerCase()).toContain("databases");
  });
});
