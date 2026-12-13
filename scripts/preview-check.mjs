import puppeteer from "puppeteer-core";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const BASE = process.env.BASE;
const jobText = readFileSync(join(process.cwd(), "tests/fixtures/job.txt"), "utf8");
const cvPath = join(process.cwd(), "tests/fixtures/cv.pdf");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 950 });
await p.goto(BASE + "/#tool", { waitUntil: "networkidle0" });
await sleep(600);
await (await p.$("#cv-input")).uploadFile(cvPath);
await p.type("#job-title", "Bioinformatics Scientist");
await p.type("#job-description", jobText);
await p.click('button[type="submit"]');
await p.waitForFunction(() => document.querySelector(".report"), { timeout: 90000 });
await p.waitForFunction(() => document.querySelector(".label-ai") && !document.body.textContent.includes("Reading your CV and the posting"), { timeout: 90000 }).catch(() => {});
await sleep(2500);
const out = await p.evaluate(() => ({
  score: document.querySelector(".score-value")?.textContent,
  verdict: document.querySelector(".verdict")?.textContent?.trim(),
  aiCards: document.querySelectorAll(".finding").length,
  aiUnavailable: /AI review unavailable/.test(document.body.textContent || ""),
  quota: [...document.querySelectorAll("*")].map((e) => e.childElementCount === 0 ? e.textContent : "").filter((t) => t && /left today/.test(t))[0],
}));
console.log("PREVIEW", JSON.stringify(out));
await p.evaluate(() => document.querySelector(".report")?.scrollIntoView());
await sleep(500);
await p.screenshot({ path: "/downloads/shots3/preview-report-1440.png" });
await b.close();
