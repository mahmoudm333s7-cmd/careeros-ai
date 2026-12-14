import { SHELL } from "../lib/i18n.ts";
import { REPORT_STRINGS } from "../lib/i18n/report.ts";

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
lines.push("Two terms follow Mahmoud's decision: gaps is الفجوات, the written review is التحليل المكتوب.");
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
console.log(lines.join("\n"));
