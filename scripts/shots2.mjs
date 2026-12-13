import puppeteer from "puppeteer-core";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.BASE ?? "http://127.0.0.1:3000";
const OUT = "/downloads/shots2";
const jobText = readFileSync(join(process.cwd(), "tests/fixtures/job.txt"), "utf8");
const cvPath = join(process.cwd(), "tests/fixtures/cv.pdf");

const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: "new",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

async function run(width, height, tag, mobile) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  await page.goto(BASE, { waitUntil: "networkidle0" });
  await page.waitForSelector(".hero");
  await new Promise((r) => setTimeout(r, 3200));
  await page.screenshot({ path: join(OUT, `hero-${tag}.png`) });

  await page.evaluate(() => document.querySelector("#tool")?.scrollIntoView());
  await new Promise((r) => setTimeout(r, 400));
  await page.screenshot({ path: join(OUT, `tool-${tag}.png`) });

  const input = await page.$("#cv-input");
  await input.uploadFile(cvPath);
  await page.type("#job-title", "Bioinformatics Scientist");
  await page.type("#job-description", jobText);
  const t0 = Date.now();
  await page.click('button[type="submit"]');
  await page.waitForFunction(() => document.querySelector(".report") || document.querySelector(".alert-bad"), { timeout: 90000 });
  const early = Date.now() - t0;
  await new Promise((r) => setTimeout(r, 600));
  await page.evaluate(() => document.querySelector(".report")?.scrollIntoView());
  await page.screenshot({ path: join(OUT, `report-${tag}.png`), fullPage: true });
  await page.waitForFunction(() => document.querySelector(".label-ai") && !document.body.textContent.includes("Reading your CV and the posting"), { timeout: 90000 }).catch(() => {});
  await new Promise((r) => setTimeout(r, 1500));
  await page.screenshot({ path: join(OUT, `report-ai-${tag}.png`), fullPage: true });

  const summary = await page.evaluate(() => ({
    score: document.querySelector(".score-value")?.textContent,
    verdict: document.querySelector(".verdict")?.textContent?.trim(),
    bars: [...document.querySelectorAll(".bar-row")].map((row) => ({
      name: row.querySelector(".bar-name")?.textContent,
      score: row.querySelector(".bar-score")?.textContent,
    })),
    aiSummary: document.querySelector(".tab-panel p")?.textContent?.slice(0, 90),
    findings: document.querySelectorAll(".finding").length,
    highlights: document.querySelectorAll(".cv-line .mark.bad").length,
    courses: document.querySelectorAll(".course-row").length,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }));
  console.log(tag, "report in", early, "ms", JSON.stringify(summary));
  await page.close();
}

await run(1440, 950, "1440", false);
await run(360, 780, "360", true);
await browser.close();
console.log("done");
