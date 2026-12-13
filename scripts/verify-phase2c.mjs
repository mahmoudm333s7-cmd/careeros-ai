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
p.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 120)); });

// overflow + CLS at six widths
for (const w of [320, 375, 430, 768, 1024, 1440]) {
  await p.setViewport({ width: w, height: 900, isMobile: w < 768, hasTouch: w < 768 });
  await p.goto(BASE + "/", { waitUntil: "networkidle0" });
  await p.evaluate(() => {
    window.__cls = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__cls += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  await sleep(400);
  await p.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
  await sleep(400);
  const m = await p.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    cls: Number(window.__cls?.toFixed(4)),
    storyPinned: Boolean(document.querySelector(".story-stage")),
    steps: document.querySelectorAll(".step-card").length,
  }));
  console.log("W" + w, JSON.stringify(m));
}

// keyboard: skip link + mobile menu escape
await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
await p.goto(BASE + "/", { waitUntil: "networkidle0" });
await sleep(400);
await p.keyboard.press("Tab");
const firstFocus = await p.evaluate(() => ({ tag: document.activeElement?.tagName, text: document.activeElement?.textContent?.trim().slice(0, 40), cls: document.activeElement?.className }));
console.log("FIRST_TAB", JSON.stringify(firstFocus));
const menuOpen = await p.evaluate(() => {
  const btn = document.querySelector(".menu-btn");
  btn?.focus();
  btn?.click();
  return { expanded: btn?.getAttribute("aria-expanded"), menu: Boolean(document.querySelector("#mobile-menu")) };
});
await sleep(200);
await p.keyboard.press("Escape");
await sleep(200);
const afterEscape = await p.evaluate(() => ({
  expanded: document.querySelector(".menu-btn")?.getAttribute("aria-expanded"),
  menu: Boolean(document.querySelector("#mobile-menu")),
  focus: document.activeElement?.className,
}));
console.log("MENU", JSON.stringify(menuOpen), JSON.stringify(afterEscape));

// axe: home desktop, home mobile, sample report, real report
await p.setViewport({ width: 1440, height: 950 });
await p.goto(BASE + "/", { waitUntil: "networkidle0" });
await sleep(1200);
await axe(p, "HOME_1440");
await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
await sleep(600);
await axe(p, "HOME_390");
await p.setViewport({ width: 1440, height: 950 });
await sleep(400);
await p.evaluate(() => {
  const link = [...document.querySelectorAll("a")].find((a) => /See a sample report/.test(a.textContent || ""));
  link?.click();
});
await sleep(2200);
await axe(p, "SAMPLE_REPORT");
await p.evaluate(() => document.querySelector("#tool")?.scrollIntoView());
await sleep(300);
await (await p.$("#cv-input")).uploadFile(join(process.cwd(), "tests/fixtures/cv.pdf"));
await p.type("#job-title", "Bioinformatics Scientist");
await p.type("#job-description", jobText);
await p.click('button[type="submit"]');
await p.waitForFunction(() => document.querySelector(".report") && !document.querySelector(".stage-panel"), { timeout: 90000 });
await sleep(1500);
await axe(p, "REPORT_1440");
const rep = await p.evaluate(() => ({
  band: document.querySelector(".report-read")?.textContent,
  counts: document.querySelector(".report-counts")?.textContent?.replace(/\s+/g, " ").trim(),
  cards: [...document.querySelectorAll(".card-label")].map((c) => c.textContent.trim()),
  disclosure: document.querySelectorAll(".disclosure").length,
}));
console.log("REPORT", JSON.stringify(rep));
console.log("ERRORS", JSON.stringify(errors.slice(0, 5)));
await b.close();
