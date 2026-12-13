import puppeteer from "puppeteer-core";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const BASE = process.env.BASE ?? "http://127.0.0.1:3000";
const OUT = "/downloads/shots4";
const jobText = readFileSync(join(process.cwd(), "tests/fixtures/job.txt"), "utf8");
const cvPath = join(process.cwd(), "tests/fixtures/cv.pdf");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const widths = [320, 375, 430, 768, 1024, 1440];
const p0 = await b.newPage();
for (const w of widths) {
  await p0.setViewport({ width: w, height: 900, isMobile: w < 768, hasTouch: w < 768 });
  await p0.goto(BASE + "/", { waitUntil: "networkidle0" });
  await sleep(700);
  const m = await p0.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    eyebrow: document.querySelector(".hero-eyebrow")?.textContent,
    cta: document.querySelector(".hero-actions .btn")?.textContent,
    note: document.querySelector(".hero-note")?.textContent,
    facts: document.querySelector(".facts-row")?.textContent?.replace(/\s+/g, " ").trim().slice(0, 90),
    steps: [...document.querySelectorAll(".steps-inline-item")].map((s) => s.textContent.replace(/\s+/g, " ").trim()),
    label: document.querySelector(".sample-score")?.textContent?.trim(),
    nav: [...document.querySelectorAll(".nav-links a")].map((a) => a.textContent),
  }));
  console.log("W" + w, JSON.stringify(m));
}
await p0.close();
const p = await b.newPage();
const errors = [];
p.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text().slice(0, 160)); });
p.on("pageerror", (e) => errors.push("pageerror: " + e.message.slice(0, 160)));
await p.setViewport({ width: 1440, height: 950 });
await p.goto(BASE + "/#tool", { waitUntil: "networkidle0" });
await sleep(600);
await (await p.$("#cv-input")).uploadFile(cvPath);
await p.type("#job-title", "Bioinformatics Scientist");
await p.type("#job-description", jobText);
await p.click('button[type="submit"]');
const seen = [];
const t0 = Date.now();
while (Date.now() - t0 < 25000) {
  const snapshot = await p.evaluate(() => {
    const stages = [...document.querySelectorAll(".stage")].map((s) => s.className.replace("stage is-", "") + ":" + s.textContent.replace(/\s+/g, " ").trim());
    return { stages, busy: Boolean(document.querySelector(".stage-panel")), report: Boolean(document.querySelector(".report")) };
  });
  const key = snapshot.stages.join("|");
  if (key && seen[seen.length - 1] !== key) seen.push(key);
  if (snapshot.report && !snapshot.busy) break;
  await sleep(120);
}
console.log("STAGES", JSON.stringify(seen));
await sleep(1500);
const result = await p.evaluate(() => ({
  score: document.querySelector(".score-value")?.textContent,
  aiCards: document.querySelectorAll(".finding").length,
  aiUnavailable: /AI review unavailable/.test(document.body.textContent || ""),
  formHidden: !document.querySelector("#cv-input"),
  overflow: document.documentElement.scrollWidth - window.innerWidth,
}));
console.log("RESULT", JSON.stringify(result));
await p.evaluate(() => document.querySelector(".report")?.scrollIntoView());
await sleep(500);
await p.screenshot({ path: join(OUT, "report-1440.png") });
console.log("CONSOLE_ERRORS", JSON.stringify(errors.slice(0, 5)));
await p.close();
const rm = await b.newPage();
await rm.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
await rm.setViewport({ width: 1440, height: 950 });
await rm.goto(BASE + "/", { waitUntil: "networkidle0" });
await sleep(500);
console.log("REDUCED", JSON.stringify(await rm.evaluate(() => ({
  heroOpacity: getComputedStyle(document.querySelector("h1")).opacity,
  heroTransform: getComputedStyle(document.querySelector("h1")).transform,
  artTransform: getComputedStyle(document.querySelector(".hero-art")).transform,
  label: document.querySelector(".sample-score")?.textContent?.trim(),
  reveals: [...document.querySelectorAll(".reveal")].map((r) => r.getAttribute("data-reveal")),
}))));
await rm.close();
await b.close();
console.log("done");
