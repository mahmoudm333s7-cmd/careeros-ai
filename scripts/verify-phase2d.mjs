import puppeteer from "puppeteer-core";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const BASE = process.env.BASE ?? "http://127.0.0.1:3000";
const axeSource = readFileSync(join(process.cwd(), "node_modules/axe-core/axe.min.js"), "utf8");
const jobText = readFileSync(join(process.cwd(), "tests/fixtures/job.txt"), "utf8");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-dev-shm-usage"] });
async function axe(page, label) {
  await page.evaluate(axeSource);
  const res = await page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } });
    return r.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(" ")).slice(0, 3) }));
  });
  console.log("AXE", label, JSON.stringify(res));
}
const p = await b.newPage();
const errors = [];
p.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
await p.goto(BASE + "/", { waitUntil: "networkidle0" });
await sleep(500);
await p.keyboard.press("Tab");
console.log("FIRST_TAB", JSON.stringify(await p.evaluate(() => ({ tag: document.activeElement?.tagName, cls: document.activeElement?.className, text: document.activeElement?.textContent?.trim().slice(0, 30) }))));
await p.keyboard.press("Enter");
await sleep(700);
console.log("AFTER_SKIP", JSON.stringify(await p.evaluate(() => ({ hash: location.hash, focus: document.activeElement?.id || document.activeElement?.className, top: Math.round(document.querySelector("#tool").getBoundingClientRect().top) }))));
await p.evaluate(() => window.scrollTo(0, 0));
await p.click(".menu-btn");
await sleep(300);
const open = await p.evaluate(() => ({ expanded: document.querySelector(".menu-btn")?.getAttribute("aria-expanded"), menu: Boolean(document.querySelector("#mobile-menu")), controls: document.querySelector(".menu-btn")?.getAttribute("aria-controls") }));
await p.keyboard.press("Escape");
await sleep(300);
const closed = await p.evaluate(() => ({ expanded: document.querySelector(".menu-btn")?.getAttribute("aria-expanded"), menu: Boolean(document.querySelector("#mobile-menu")), focus: document.activeElement?.className }));
console.log("MENU", JSON.stringify(open), JSON.stringify(closed));
await p.setViewport({ width: 1440, height: 950 });
await p.goto(BASE + "/#scoring", { waitUntil: "networkidle0" });
await sleep(700);
await p.evaluate(() => document.querySelector('[role="tab"]')?.focus());
await p.keyboard.press("ArrowRight");
await sleep(250);
console.log("TABLIST", JSON.stringify(await p.evaluate(() => ({
  selected: [...document.querySelectorAll('[role="tab"]')].map((t) => t.getAttribute("aria-selected")),
  focus: document.activeElement?.id,
  panel: document.querySelector("#seg-panel")?.getAttribute("aria-labelledby"),
  meter: document.querySelector(".seg-meter span")?.style.width,
}))));
await axe(p, "HOME_1440");
await p.goto(BASE + "/#tool", { waitUntil: "networkidle0" });
await sleep(500);
await p.evaluate(() => {
  const link = [...document.querySelectorAll("a")].find((a) => /See a sample report/.test(a.textContent || ""));
  link?.click();
});
await sleep(2000);
await axe(p, "SAMPLE_REPORT");
await (await p.$("#cv-input")).uploadFile(join(process.cwd(), "tests/fixtures/cv.pdf"));
await p.type("#job-title", "Bioinformatics Scientist");
await p.type("#job-description", jobText);
await p.click('button[type="submit"]');
await p.waitForFunction(() => document.querySelector(".report") && !document.querySelector(".stage-panel"), { timeout: 90000 });
await sleep(1500);
console.log("SAMPLE_CLOSED", JSON.stringify(await p.evaluate(() => ({ sample: Boolean(document.querySelector(".sample-report")), titles: [...document.querySelectorAll("#report-title")].length }))));
await axe(p, "REPORT_1440");
await p.evaluate(() => {
  const tab = [...document.querySelectorAll('[role="tab"]')].find((t) => /skill/i.test(t.textContent || ""));
  tab?.click();
});
await sleep(800);
await axe(p, "REPORT_KEYWORDS");
console.log("ERRORS", JSON.stringify(errors.slice(0, 4)));
await b.close();
