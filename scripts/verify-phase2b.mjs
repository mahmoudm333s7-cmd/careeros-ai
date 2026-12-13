import puppeteer from "puppeteer-core";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const BASE = process.env.BASE ?? "http://127.0.0.1:3000";
const OUT = "/downloads/shots4";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const p = await b.newPage();
const errors = [];
p.on("pageerror", (e) => errors.push("pageerror: " + e.message.slice(0, 120)));
const apiCalls = [];
p.on("request", (r) => { if (r.url().includes("/api/")) apiCalls.push(r.url().replace(BASE, "")); });
await p.setViewport({ width: 1440, height: 950 });
await p.goto(BASE + "/", { waitUntil: "networkidle0" });
await sleep(800);
await p.evaluate(() => {
  const link = [...document.querySelectorAll("a")].find((a) => /See a sample report/.test(a.textContent || ""));
  link?.click();
});
await sleep(2500);
const sample = await p.evaluate(() => ({
  present: Boolean(document.querySelector(".sample-report")),
  banner: document.querySelector(".report-banner")?.textContent?.trim(),
  title: document.querySelector(".report-title")?.textContent?.trim(),
  score: document.querySelector(".score-value")?.textContent,
  cards: [...document.querySelectorAll(".card-label")].map((c) => c.textContent.trim()),
  aiLine: /AI review is hidden|AI review unavailable/.test(document.body.textContent || ""),
}));
console.log("SAMPLE_REPORT", JSON.stringify(sample));
console.log("API_CALLS", JSON.stringify(apiCalls));
await p.evaluate(() => document.querySelector(".sample-report")?.scrollIntoView({ block: "start" }));
await sleep(600);
await p.screenshot({ path: join(OUT, "sample-report-1440.png") });
await p.goto(BASE + "/#tool", { waitUntil: "networkidle0" });
await sleep(500);
await (await p.$("#cv-input")).uploadFile(join(process.cwd(), "tests/fixtures/cv.pdf"));
await p.type("#job-title", "Bioinformatics Scientist");
await p.type("#job-description", readFileSync(join(process.cwd(), "tests/fixtures/job.txt"), "utf8"));
await p.click('button[type="submit"]');
await p.waitForFunction(() => document.querySelector(".report"), { timeout: 60000 });
const ticks = [];
for (let i = 0; i < 12; i += 1) {
  ticks.push(await p.evaluate(() => document.querySelector(".score-value")?.textContent));
  await sleep(80);
}
const settled = await p.evaluate(() => ({
  score: document.querySelector(".score-value")?.textContent,
  ariaLabel: document.querySelector(".score-circle svg")?.getAttribute("aria-label"),
  hidden: document.querySelector(".score-inner")?.getAttribute("aria-hidden"),
}));
console.log("COUNTUP", JSON.stringify(ticks), JSON.stringify(settled));
console.log("ERRORS", JSON.stringify(errors.slice(0, 3)));
await b.close();
