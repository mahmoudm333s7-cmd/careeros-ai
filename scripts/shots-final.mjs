import puppeteer from "puppeteer-core";
import { readFileSync } from "node:fs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = process.env.BASE;
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-dev-shm-usage"] });
for (const [w, h, tag, mobile] of [[1440, 950, "1440", false], [390, 844, "390", true]]) {
  const p = await b.newPage();
  await p.setViewport({ width: w, height: h, isMobile: mobile, hasTouch: mobile });
  await p.goto(BASE + "/", { waitUntil: "networkidle0" });
  await sleep(2600);
  await p.screenshot({ path: `/downloads/shots5/landing-${tag}.png` });
  await p.close();
}
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 950 });
await p.goto(BASE + "/#tool", { waitUntil: "networkidle0" });
await sleep(500);
await (await p.$("#cv-input")).uploadFile("/downloads/careeros/tests/fixtures/cv.pdf");
await p.type("#job-title", "Bioinformatics Scientist");
await p.type("#job-description", readFileSync("/downloads/careeros/tests/fixtures/job.txt", "utf8"));
await p.click('button[type="submit"]');
await p.waitForFunction(() => document.querySelector(".report") && !document.querySelector(".stage-panel"), { timeout: 90000 });
await sleep(2500);
await p.evaluate(() => document.querySelector(".report")?.scrollIntoView());
await sleep(600);
await p.screenshot({ path: "/downloads/shots5/report-1440.png" });
await b.close();
console.log("shots done");
