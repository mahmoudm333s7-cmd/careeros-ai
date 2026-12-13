import type { AnalysisResult } from "./types";

function confidenceLabel(value: number): string {
  if (value >= 0.8) return "high confidence";
  if (value >= 0.55) return "medium confidence";
  return "low confidence";
}

/** Plain Markdown export of a finished analysis, for the download button. */
export function buildMarkdownReport(result: AnalysisResult): string {
  const lines: string[] = [];
  const { scores, cv, job, keywords, benchmark, ai, courses, meta } = result;

  lines.push(`# CareerOS report - ${job.title}`);
  lines.push("");
  lines.push(
    `Generated ${new Date(meta.generatedAt).toUTCString()} · ${
      meta.aiMode === "stub" ? "STUB AI (no model was called)" : `AI: ${meta.model}`
    }`,
  );
  lines.push("");
  lines.push(`**Overall ATS score: ${scores.overall}/100 - ${scores.band}**`);
  lines.push("");
  lines.push(
    `CV: ${cv.fileName} (${cv.fileKind.toUpperCase()}${cv.pages ? `, ${cv.pages} page${cv.pages === 1 ? "" : "s"}` : ""}), ${cv.words} words, ${cv.bullets} bullets, ${cv.quantifiedBullets} quantified.`,
  );
  lines.push("");
  lines.push("## Subscores");
  lines.push("");
  lines.push("| Subscore | Score | Weight | Why |");
  lines.push("| --- | --- | --- | --- |");
  for (const s of scores.subscores) {
    lines.push(`| ${s.label} | ${s.score}/100 | ${s.weight}% | ${s.reason.replace(/\|/g, "\\|")} |`);
  }
  lines.push("");
  for (const s of scores.subscores) {
    lines.push(`### ${s.label} - ${s.score}/100`);
    for (const d of s.details) lines.push(`- ${d}`);
    lines.push("");
  }

  lines.push("## Keyword coverage");
  lines.push("");
  lines.push(
    `Weighted coverage: ${keywords.coverage}%. Matched ${keywords.matched.length}, missing ${keywords.missing.length}.`,
  );
  lines.push("");
  if (keywords.missing.length) {
    lines.push(`**Missing:** ${keywords.missing.map((k) => k.label).join(", ")}`);
    lines.push("");
  }

  lines.push(`## Fit against the ${benchmark.roleTitle} benchmark`);
  lines.push("");
  lines.push(`Coverage ${benchmark.coverage}% (benchmark reviewed ${meta.benchmarkReviewed}).`);
  lines.push("");
  lines.push(`- Present: ${benchmark.skills.filter((s) => s.present).map((s) => s.label).join(", ") || "none"}`);
  lines.push(`- Missing: ${benchmark.skills.filter((s) => !s.present).map((s) => s.label).join(", ") || "none"}`);
  lines.push("");

  lines.push("## AI summary");
  lines.push("");
  lines.push(ai.summary);
  lines.push("");
  if (ai.strengths.length) {
    lines.push("### Strengths");
    lines.push("");
    for (const s of ai.strengths) {
      lines.push(`- **${s.title}** (${confidenceLabel(s.confidence)}) - ${s.detail} _Why: ${s.reason}_`);
    }
    lines.push("");
  }
  if (ai.gaps.length) {
    lines.push("### Gaps");
    lines.push("");
    for (const g of ai.gaps) {
      lines.push(`- **${g.title}** (${confidenceLabel(g.confidence)}) - ${g.detail} _Why: ${g.reason}_`);
    }
    lines.push("");
  }
  if (ai.rewrites.length) {
    lines.push("### Suggested rewrites");
    lines.push("");
    for (const r of ai.rewrites) {
      lines.push(`- Before: ${r.before}`);
      lines.push(`  After: ${r.after}`);
      lines.push(`  Why: ${r.why} (${confidenceLabel(r.confidence)})`);
    }
    lines.push("");
  }

  if (courses.length) {
    lines.push("## Courses that close these gaps");
    lines.push("");
    for (const c of courses) {
      lines.push(
        `- ${c.free ? "Free" : `Paid${c.price ? ` (${c.price})` : ""}`}: [${c.title}](${c.url}) - ${c.provider}. ${c.why}`,
      );
    }
    lines.push("");
  }

  if (result.notes.length) {
    lines.push("## Notes and limits");
    lines.push("");
    for (const note of result.notes) lines.push(`- ${note}`);
    lines.push("");
  }

  lines.push("---");
  lines.push("");
  lines.push(
    "Scores are computed in code from measurable properties of the CV text; the AI writes the qualitative findings. See the project README for the scoring method.",
  );
  return lines.join("\n");
}
