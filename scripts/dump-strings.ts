// @ts-nocheck
import { SHELL } from "../lib/i18n.ts";
import { REPORT_STRINGS } from "../lib/i18n/report.ts";
import { PAGE } from "../lib/i18n/page.ts";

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
lines.push("Not in this sheet yet: the 102 skill explanations and the course category labels. They are the next block.");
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
console.log(lines.join("\n"));
