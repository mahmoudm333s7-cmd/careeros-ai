// @ts-nocheck
import { SHELL } from "../lib/i18n.ts";
import { REPORT_STRINGS } from "../lib/i18n/report.ts";
import { PAGE } from "../lib/i18n/page.ts";
import { SKILL_WHAT_AR } from "../lib/i18n/skills.ts";
import { WHY_AR } from "../lib/i18n/why.ts";
import { WHY } from "../lib/why.ts";
import { readFileSync } from "node:fs";

function rows(prefix: string, en: unknown, ar: unknown, out: string[]) {
  if (en && ar && typeof en === "object" && typeof ar === "object" && !Array.isArray(en)) {
    for (const key of Object.keys(en as Record<string, unknown>)) {
      rows(`${prefix}${key}`, (en as Record<string, unknown>)[key], (ar as Record<string, unknown>)[key], out);
    }
    return;
  }
  if (Array.isArray(en) && Array.isArray(ar)) {
    en.forEach((value, index) => {
      out.push(`| ${prefix}${index} | ${String(value)} | ${String(ar[index] ?? "")} |`);
    });
    return;
  }
  if (typeof en === "function") {
    out.push(`| ${prefix} | (function) | (function) |`);
    return;
  }
  out.push(`| ${prefix} | ${String(en)} | ${String(ar)} |`);
}

const lines: string[] = [];
lines.push("# CareerOS Arabic text for review");
lines.push("");
lines.push("Every string below is hand-written Arabic, not machine output. English on the left, Arabic on the right.");
lines.push("Terminology follows Mahmoud's decisions: gaps is الفجوات, the written review is التحليل المكتوب, and ATS stays ATS.");
lines.push("");
lines.push("Still English on purpose: the sample CV and its weak lines (the CV itself is English), course and provider names, skill names in the chips, and the words quoted from a CV.");
lines.push("");
lines.push("Not in this sheet yet: the course category labels, and the words the model writes in the written review (those are Gemini output, not ours).");
lines.push("");
for (const section of ["nav", "hero", "tool"] as const) {
  lines.push(`## ${section}`);
  lines.push("");
  lines.push("| key | English | Arabic |");
  lines.push("| --- | --- | --- |");
  rows("", SHELL.en[section], SHELL.ar[section], lines);
  lines.push("");
}
lines.push(`## shell.skip`);
lines.push("");
lines.push(`| key | English | Arabic |`);
lines.push(`| --- | --- | --- |`);
lines.push(`| skip | ${SHELL.en.skip} | ${SHELL.ar.skip} |`);
lines.push(`| langLabel | ${SHELL.en.langLabel} | ${SHELL.ar.langLabel} |`);
lines.push("");
lines.push("## report");
lines.push("");
lines.push("| key | English | Arabic |");
lines.push("| --- | --- | --- |");
rows("", REPORT_STRINGS.en, REPORT_STRINGS.ar, lines);
lines.push("");
lines.push("## page sections");
lines.push("");
lines.push("| key | English | Arabic |");
lines.push("| --- | --- | --- |");
rows("", PAGE.en, PAGE.ar, lines);
lines.push("");
lines.push("### sentences built with numbers");
lines.push("");
lines.push("| key | English | Arabic |");
lines.push("| --- | --- | --- |");
const enCells = [
  PAGE.en.scoring.note(13, "2026-12-13"),
  ...PAGE.en.privacy.doPoints(3),
  PAGE.en.privacy.closing(65),
  PAGE.en.sample.found(9),
  PAGE.en.sample.detail(78, 12, 2),
];
const arCells = [
  PAGE.ar.scoring.note(13, "2026-12-13"),
  ...PAGE.ar.privacy.doPoints(3),
  PAGE.ar.privacy.closing(65),
  PAGE.ar.sample.found(9),
  PAGE.ar.sample.detail(78, 12, 2),
];
enCells.forEach((cell, index) => {
  lines.push(`| sentence${index + 1} | ${cell} | ${arCells[index] ?? ""} |`);
});
lines.push("");
lines.push("## why this matters (the line under an issue)");
lines.push("");
lines.push("| key | English | Arabic |");
lines.push("| --- | --- | --- |");
for (const key of Object.keys(WHY) as (keyof typeof WHY)[]) {
  lines.push(`| ${key} | ${WHY[key]} | ${WHY_AR[key]} |`);
}
lines.push("");
lines.push("## skill explanations (102)");
lines.push("");
lines.push("| id | English | Arabic |");
lines.push("| --- | --- | --- |");
const terms = JSON.parse(readFileSync(new URL("../data/skills.json", import.meta.url), "utf8")).terms as {
  id: string;
  what?: string;
}[];
for (const term of terms) {
  if (!term.what) continue;
  lines.push(`| ${term.id} | ${term.what} | ${SKILL_WHAT_AR[term.id] ?? ""} |`);
}
lines.push("");
console.log(lines.join("\n"));
