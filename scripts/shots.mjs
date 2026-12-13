import puppeteer from "puppeteer-core";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.BASE ?? "http://127.0.0.1:3000";
const OUT = process.env.OUT ?? "/downloads/shots";
const jobText = readFileSync(join(process.cwd(), "tests/fixtures/job.txt"), "utf8");
const cvPath = join(process.cwd(), "tests/fixtures/cv.pdf");

const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: "new",
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--font-render-hinting=none"],
});

async function shot(page, name, fullPage = true) {
  await page.screenshot({ path: join(OUT, name), fullPage });
  console.log("shot", name);
}

// ---------- desktop: landing ----------
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 980, deviceScaleFactor: 1 });
await page.goto(BASE, { waitUntil: "networkidle0" });
await page.waitForSelector(".analyzer");
await shot(page, "01-landing-1440.png");

// ---------- fill the form ----------
const input = await page.$("#cv-input");
await input.uploadFile(cvPath);
await page.type("#job-title", "Bioinformatics Scientist");
await page.type("#job-description", jobText);
await shot(page, "02-form-filled-1440.png", false);

// ---------- run the analysis ----------
const started = Date.now();
await page.click('button[type="submit"]');
await page.waitForFunction(() => document.querySelector(".results") || document.querySelector(".alert-error"), { timeout: 60000 });
const errText = await page.evaluate(() => document.querySelector(".alert-error")?.textContent ?? null);
if (errText) throw new Error("analysis failed in browser: " + errText);
console.log("analysis rendered in", Date.now() - started, "ms");
await new Promise((r) => setTimeout(r, 900));
await shot(page, "03-results-1440.png");

const summary = await page.evaluate(() => {
  const num = (sel) => document.querySelector(sel)?.textContent?.trim() ?? null;
  const subs = [...document.querySelectorAll(".subscore")].map((el) => ({
    label: el.querySelector(".label")?.textContent?.trim(),
    score: el.querySelector(".score")?.textContent?.trim(),
    reason: el.querySelector(".reason")?.textContent?.trim(),
  }));
  return {
    overall: num(".gauge-number"),
    band: num(".score-card .band"),
    headline: num(".score-card .headline"),
    subs,
    stubBanner: Boolean(document.querySelector(".stub-banner")),
    courseCards: document.querySelectorAll(".course").length,
    findings: document.querySelectorAll(".finding").length,
    rewrites: document.querySelectorAll(".rewrite").length,
    missingChips: document.querySelectorAll(".chip-miss").length,
  };
});
console.log("PAGE_SUMMARY", JSON.stringify(summary, null, 1));

// ---------- overflow check at 1440 ----------
const overflow1440 = await page.evaluate(() => ({
  scrollW: document.documentElement.scrollWidth,
  clientW: document.documentElement.clientWidth,
}));
console.log("OVERFLOW_1440", JSON.stringify(overflow1440));

// ---------- mobile 390: fresh page, landing + results ----------
const mobile = await browser.newPage();
await mobile.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await mobile.goto(BASE, { waitUntil: "networkidle0" });
await shot(mobile, "04-landing-390.png");
const input2 = await mobile.$("#cv-input");
await input2.uploadFile(cvPath);
await mobile.type("#job-title", "Bioinformatics Scientist");
await mobile.type("#job-description", jobText);
await mobile.click('button[type="submit"]');
await mobile.waitForFunction(() => document.querySelector(".results") || document.querySelector(".alert-error"), { timeout: 60000 });
await new Promise((r) => setTimeout(r, 900));
await shot(mobile, "05-results-390.png");
const overflow390 = await mobile.evaluate(() => ({
  scrollW: document.documentElement.scrollWidth,
  clientW: document.documentElement.clientWidth,
}));
console.log("OVERFLOW_390", JSON.stringify(overflow390));

// ---------- export buttons produce a file ----------
const downloadDir = "/tmp/dl";
const client = await page.createCDPSession();
await client.send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: downloadDir });
await page.evaluate(() => {
  const buttons = [...document.querySelectorAll(".export-row button")];
  const md = buttons.find((b) => (b.textContent ?? "").includes(".md"));
  md?.click();
});
await new Promise((r) => setTimeout(r, 1200));
const { readdirSync, statSync } = await import("node:fs");
try {
  const files = readdirSync(downloadDir).filter((f) => !f.endsWith(".crdownload"));
  console.log("DOWNLOADS", JSON.stringify(files.map((f) => ({ f, bytes: statSync(join(downloadDir, f)).size }))));
} catch (error) {
  console.log("DOWNLOADS_ERR", String(error));
}

await browser.close();
console.log("done");
