import puppeteer from "puppeteer-core";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const BASE = process.env.BASE ?? "http://127.0.0.1:3000";
const OUT = "/downloads/shots3";
const jobText = readFileSync(join(process.cwd(), "tests/fixtures/job.txt"), "utf8");
const weakCv = join(process.cwd(), "tests/fixtures/weak-cv.txt");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-dev-shm-usage"] });
async function run(tag, width, height, mobile) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  await page.goto(BASE + "/", { waitUntil: "networkidle0" });
  await sleep(1500);
  const fig = await page.$(".sample-figure");
  if (fig) await fig.screenshot({ path: join(OUT, `sample-${tag}.png`) });
  await page.setRequestInterception(true);
  page.on("request", (r) => (r.url().includes("/api/explain") ? r.abort() : r.continue()));
  await (await page.$("#cv-input")).uploadFile(weakCv);
  await page.type("#job-title", "Bioinformatics Scientist");
  await page.type("#job-description", jobText);
  await page.click('button[type="submit"]');
  await page.waitForFunction(() => document.querySelector(".report"), { timeout: 90000 });
  await sleep(2200);
  const tabs = await page.evaluate(() => [...document.querySelectorAll('.tabs [role="tab"]')].map((t) => ({ txt: t.textContent.trim(), sel: t.getAttribute("aria-selected") })));
  console.log(tag, "TABS", JSON.stringify(tabs));
  const after = await page.evaluate(() => {
    const t = [...document.querySelectorAll('.tabs [role="tab"]')].find((x) => /keyword/i.test(x.textContent || ""));
    if (!t) return { err: "no-tab" };
    t.click();
    return { clicked: t.textContent.trim() };
  });
  await sleep(1000);
  const state = await page.evaluate(() => ({
    sel: [...document.querySelectorAll('.tabs [role="tab"]')].map((t) => t.getAttribute("aria-selected")),
    h3s: [...document.querySelectorAll(".tab-body h3, .tab-panel h3")].map((h) => h.textContent.trim()).slice(0, 5),
    whyNotes: [...document.querySelectorAll(".why-note")].map((w) => w.textContent.trim().slice(0, 70)),
    kwGroups: [...document.querySelectorAll(".kw-group .kw-head h3")].map((h) => h.textContent.trim()),
  }));
  console.log(tag, "AFTER", JSON.stringify(after), JSON.stringify(state));
  await page.evaluate(() => document.querySelector(".tab-body")?.scrollIntoView({ block: "start" }));
  await sleep(400);
  await page.screenshot({ path: join(OUT, `keywords-${tag}.png`) });
  await page.close();
}
await run("390", 390, 844, true);
await run("1440", 1440, 950, false);
await browser.close();
console.log("done");
