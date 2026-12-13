import type { LocalScore } from "./score";
import type { AIExplanation } from "./types";

export interface ReportInput {
  jobTitle: string;
  fileName: string;
  kind: string;
  pages: number | null;
  local: LocalScore;
  ai: AIExplanation | null;
  aiError: string | null;
  generatedAt: string;
}

function confidenceLabel(value: number): string {
  if (value >= 0.8) return "high confidence";
  if (value >= 0.55) return "medium confidence";
  return "low confidence";
}

/** The download button: a plain Markdown report, no styling to decode. */
export function buildReportMarkdown(input: ReportInput): string {
  const { local, ai, aiError } = input;
  const { scores, facts, keywords, benchmark } = local;
  const lines: string[] = [];

  lines.push(`# CareerOS report - ${input.jobTitle}`);
  lines.push("");
  lines.push(
    `Generated ${new Date(input.generatedAt).toUTCString()} · AI: ${ai ? (ai.stub ? "stub (no model)" : ai.model ?? "gemini") : "unavailable"}`,
  );
  lines.push("");
  lines.push(`**Overall score: ${scores.overall}/100 - ${scores.band}**`);
  lines.push("");
  lines.push(
    `CV: ${input.fileName} (${input.kind.toUpperCase()}${input.pages ? `, ${input.pages} page${input.pages === 1 ? "" : "s"}` : ""}), ${facts.wordCount} words, ${facts.bulletCount} bullets, ${facts.quantifiedBullets} quantified.`,
  );
  lines.push("");
  lines.push("## Subscores (counted from the CV text)");
  lines.push("");
  lines.push("| Subscore | Score | Weight | Why |");
  lines.push("| --- | --- | --- | --- |");
  for (const sub of scores.subscores) {
    lines.push(`| ${sub.label} | ${sub.score}/100 | ${sub.weight}% | ${sub.reason.replace(/\|/g, "\\|")} |`);
  }
  lines.push("");
  for (const sub of scores.subscores) {
    lines.push(`### ${sub.label} - ${sub.score}/100`);
    for (const detail of sub.details) lines.push(`- ${detail}`);
    lines.push("");
  }

  lines.push("## Keywords (counted)");
  lines.push("");
  lines.push(`Weighted coverage ${keywords.coverage}%.`);
  lines.push("");
  const groups = [
    { label: "Core (x3)", weight: 3 },
    { label: "Secondary (x2)", weight: 2 },
    { label: "Posting (x1)", weight: 1 },
  ];
  for (const group of groups) {
    const all = [...keywords.matched, ...keywords.missing].filter((hit) => hit.weight === group.weight);
    if (!all.length) continue;
    const present = all.filter((hit) => hit.inCV).map((hit) => hit.label);
    const missing = all.filter((hit) => !hit.inCV).map((hit) => hit.label);
    lines.push(`**${group.label}**`);
    lines.push(`- Present: ${present.join(", ") || "none"}`);
    lines.push(`- Missing: ${missing.join(", ") || "none"}`);
    lines.push("");
  }

  lines.push(`## Benchmark: ${benchmark.roleTitle} (${benchmark.coverage}%)`);
  lines.push("");
  lines.push(`Matched from: ${benchmark.matchedFrom}`);
  lines.push("");

  lines.push("## Written review (AI)");
  lines.push("");
  if (aiError) {
    lines.push(`The written review was unavailable: ${aiError}`);
  } else if (!ai) {
    lines.push("The written review had not arrived when this report was downloaded.");
  } else {
    lines.push(ai.summary);
    lines.push("");
    if (ai.strengths.length) {
      lines.push("### Strengths");
      lines.push("");
      for (const item of ai.strengths) {
        lines.push(`- **${item.title}** (${confidenceLabel(item.confidence)}) - ${item.detail} _Why: ${item.reason}_`);
      }
      lines.push("");
    }
    if (ai.gaps.length) {
      lines.push("### Gaps");
      lines.push("");
      for (const item of ai.gaps) {
        lines.push(`- **${item.title}** (${confidenceLabel(item.confidence)}) - ${item.detail} _Why: ${item.reason}_`);
      }
      lines.push("");
    }
    if (ai.rewrites.length) {
      lines.push("### Rewrites");
      lines.push("");
      for (const item of ai.rewrites) {
        lines.push(`- Before: ${item.before}`);
        lines.push(`  After: ${item.after}`);
        lines.push(`  Why: ${item.why} (${confidenceLabel(item.confidence)})`);
      }
      lines.push("");
    }
    lines.push(`Privacy: ${ai.redactionNote}`);
    lines.push("");
  }

  lines.push("---");
  lines.push("");
  lines.push(
    "Scores and keywords are computed in code from the CV text. The written review is written by Gemini and every rewrite is checked against the real text before it is shown.",
  );
  return lines.join("\n");
}
