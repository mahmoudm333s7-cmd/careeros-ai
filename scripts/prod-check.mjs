import puppeteer from "puppeteer-core";
import { readFileSync } from "node:fs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = process.env.BASE;
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const p = await b.newPage();
const errors = [];
p.on("pageerror", (e) => errors.push(e.message.slice(0, 100)));
await p.setViewport({ width: 1440, height: 950 });
await p.goto(BASE + "/#tool", { waitUntil: "networkidle0" });
await sleep(600);
await (await p.$("#cv-input")).uploadFile("/downloads/careeros/tests/fixtures/cv.pdf");
await p.type("#job-title", "Bioinformatics Scientist");
await p.type("#job-description", readFileSync("/downloads/careeros/tests/fixtures/job.txt", "utf8"));
await p.click('button[type="submit"]');
const seen = new Set();
const t0 = Date.now();
while (Date.now() - t0 < 60000) {
  const s = await p.evaluate(() => ({
    stages: [...document.querySelectorAll(".stage")].map((x) => x.className.replace("stage is-", "")),
    report: Boolean(document.querySelector(".report")),
    busy: Boolean(document.querySelector(".stage-panel")),
    score: document.querySelector(".score-value")?.textContent,
  }));
  s.stages.forEach((x) => seen.add(x));
  if (s.report && !s.busy) {
    const out = await p.evaluate(() => ({
      score: document.querySelector(".score-value")?.textContent,
      band: document.querySelector(".report-read")?.textContent,
      cards: [...document.querySelectorAll(".card-label")].map((c) => c.textContent.trim()),
      aiCards: document.querySelectorAll(".finding").length,
      savePdf: [...document.querySelectorAll("button")].some((b) => /Save as PDF/.test(b.textContent || "")),
      quota: [...document.querySelectorAll("span")].map((s) => s.textContent).find((t) => /left today/.test(t || "")),
    }));
    console.log("PROD_RUN", JSON.stringify({ ...out, stages: [...seen] }));
    break;
  }
  await sleep(150);
}
console.log("PROD_ERRORS", JSON.stringify(errors.slice(0, 3)));
await b.close();
