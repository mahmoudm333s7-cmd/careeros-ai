import puppeteer from "puppeteer-core";
import { readFileSync } from "node:fs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = process.env.BASE ?? "http://127.0.0.1:3000";
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const p = await b.newPage();
const calls = [];
p.on("request", (r) => { if (r.url().includes("/api/explain")) calls.push(r.url()); });
await p.setViewport({ width: 1440, height: 950 });
await p.setCookie({ name: "careeros_lang", value: "ar", domain: "127.0.0.1", path: "/" });
await p.goto(BASE + "/#tool", { waitUntil: "networkidle0" });
await sleep(600);
console.log("SITE", JSON.stringify(await p.evaluate(() => ({ lang: document.documentElement.lang, dir: document.documentElement.dir }))));
await (await p.$("#cv-input")).uploadFile("/downloads/careeros/tests/fixtures/cv.pdf");
await p.type("#job-title", "Bioinformatics Scientist");
await p.type("#job-description", readFileSync("/downloads/careeros/tests/fixtures/job.txt", "utf8"));
await p.click('button[type="submit"]');
await p.waitForFunction(() => document.querySelector(".report") && !document.querySelector(".stage-panel"), { timeout: 90000 });
await sleep(2000);
const beforeQuota = await p.evaluate(() => [...document.querySelectorAll("span")].map((s) => s.textContent).find((t) => /left today/.test(t || "")));
const beforeReview = await p.evaluate(() => document.querySelector(".tab-panel p")?.textContent?.slice(0, 80));
console.log("EN_REVIEW", JSON.stringify({ quota: beforeQuota, text: beforeReview, calls: calls.length }));
const clicked = await p.evaluate(() => {
  const btn = [...document.querySelectorAll(".report-lang button")].find((x) => /العربية/.test(x.textContent || ""));
  if (!btn) return "no-button";
  btn.click();
  return btn.textContent.trim();
});
await sleep(500);
const translating = await p.evaluate(() => [...document.querySelectorAll(".report-lang button")].map((b) => b.textContent.trim()));
await p.waitForFunction(() => {
  const p1 = document.querySelector(".tab-panel p");
  return p1 && /[\u0600-\u06FF]/.test(p1.textContent || "");
}, { timeout: 90000 }).catch(() => {});
await sleep(1200);
const afterReview = await p.evaluate(() => {
  const ar = (s) => /[\u0600-\u06FF]/.test(s || "");
  return {
    summary: document.querySelector(".tab-panel p")?.textContent?.slice(0, 140),
    isArabic: ar(document.querySelector(".tab-panel p")?.textContent),
    quota: [...document.querySelectorAll("span")].map((s) => s.textContent).find((t) => /left today/.test(t || "")),
    gaps: [...document.querySelectorAll(".finding h4")].slice(0, 2).map((h) => h.textContent),
  };
});
console.log("AR_REVIEW", JSON.stringify({ clicked, translating, ...afterReview, calls: calls.length }));
await p.evaluate(() => [...document.querySelectorAll(".report-lang button")].find((x) => /English/.test(x.textContent || ""))?.click());
await sleep(600);
await p.evaluate(() => [...document.querySelectorAll(".report-lang button")].find((x) => /العربية/.test(x.textContent || ""))?.click());
await sleep(1200);
console.log("CACHE", JSON.stringify({ callsAfterToggle: calls.length, stillArabic: await p.evaluate(() => /[\u0600-\u06FF]/.test(document.querySelector(".tab-panel p")?.textContent || "")) }));
await p.screenshot({ path: "/downloads/shots8/ar-report-1440.png" });
await b.close();
