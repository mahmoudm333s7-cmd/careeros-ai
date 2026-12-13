import { describe, expect, it } from "vitest";
import { ROLES, matchBenchmark, pickRole } from "../lib/benchmark";

const job = "We need a bioinformatics scientist to analyse RNA-seq data with R and Bioconductor.";

describe("pickRole", () => {
  it("uses an explicit selection first", () => {
    const { role, matchedFrom } = pickRole("Something odd", job, "data-analyst");
    expect(role.id).toBe("data-analyst");
    expect(matchedFrom).toBe("selection");
  });

  it("matches the job title when it names a role", () => {
    const { role, matchedFrom } = pickRole("Senior Bioinformatics Scientist", job);
    expect(role.id).toBe("bioinformatics-scientist");
    expect(matchedFrom).toBe("job-title");
  });

  it("matches a plain-language title", () => {
    expect(pickRole("Front End Developer", "").role.id).toBe("frontend-developer");
    expect(pickRole("Data Analyst", "").role.id).toBe("data-analyst");
    expect(pickRole("Machine Learning Engineer", "").role.id).toBe("ml-engineer");
  });

  it("falls back through the posting body, and says it inferred", () => {
    const { matchedFrom } = pickRole("Requisition 4471", job);
    expect(["job-text", "fallback"]).toContain(matchedFrom);
  });

  it("every role in the dataset resolves to a benchmark", () => {
    for (const role of ROLES) {
      const benchmark = matchBenchmark("R Python SQL", role);
      expect(benchmark.roleId).toBe(role.id);
      expect(benchmark.skills.length).toBeGreaterThan(10);
      expect(benchmark.coverage).toBeGreaterThanOrEqual(0);
    }
  });
});
