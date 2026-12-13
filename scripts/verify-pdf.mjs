import puppeteer from "puppeteer-core";
import { readFileSync, readdirSync } from "node:fs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = process.env.BASE ?? "http://127.0.0.1:3000";
const LANG = process.env.LANG_CODE ?? "en";
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const p = await b.newPage();
const client = await p.target().createCDPSession();
await client.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: "/downloads/dl", eventsEnabled: true });
await p.setViewport({ width: 1440, height: 950 });
if (LANG === "ar") await p.setCookie({ name: "careeros_lang", value: "ar", domain: new URL(BASE).hostname, path: "/" });
await p.goto(BASE + "/#tool", { waitUntil: "networkidle0" });
await sleep(600);
await (await p.$("#cv-input")).uploadFile("/downloads/careeros/tests/fixtures/cv.pdf");
await p.type("#job-title", "Bioinformatics Scientist");
await p.type("#job-description", readFileSync("/downloads/careeros/tests/fixtures/job.txt", "utf8"));
await p.click('button[type="submit"]');
await p.waitForFunction(() => document.querySelector(".report") && !document.querySelector(".stage-panel"), { timeout: 90000 });
await sleep(2500);
if (LANG === "ar") {
  await p.evaluate(() => [...document.querySelectorAll(".report-lang button")].find((x) => /العربية/.test(x.textContent || ""))?.click());
  await p.waitForFunction(() => /[\u0600-\u06FF]/.test(document.querySelector(".tab-panel p")?.textContent || ""), { timeout: 90000 }).catch(() => {});
  await sleep(1500);
}
const t0 = Date.now();
await p.evaluate(() => [...document.querySelectorAll("button")].find((x) => /Download report/.test(x.textContent || ""))?.click());
let file = null;
for (let i = 0; i < 80; i += 1) {
  const done = readdirSync("/downloads/dl").find((f) => f.endsWith(".pdf"));
  if (done) { file = done; break; }
  await sleep(500);
}
console.log("DOWNLOAD", JSON.stringify({ lang: LANG, base: BASE, file, ms: Date.now() - t0 }));
await b.close();
