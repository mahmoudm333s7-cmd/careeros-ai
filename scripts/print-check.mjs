import puppeteer from "puppeteer-core";
import { readFileSync } from "node:fs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 900 });
await p.goto("http://127.0.0.1:3000/#tool", { waitUntil: "networkidle0" });
await sleep(500);
await (await p.$("#cv-input")).uploadFile("/downloads/careeros/tests/fixtures/cv.pdf");
await p.type("#job-title", "Bioinformatics Scientist");
await p.type("#job-description", readFileSync("/downloads/careeros/tests/fixtures/job.txt", "utf8"));
await p.click('button[type="submit"]');
await p.waitForFunction(() => document.querySelector(".report") && !document.querySelector(".stage-panel"), { timeout: 90000 });
await sleep(2500);
// what the print media query actually hides
await p.emulateMediaType("print");
await sleep(400);
const audit = await p.evaluate(() => {
  const vis = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return "missing";
    const cs = getComputedStyle(el);
    return cs.display === "none" ? "hidden" : "visible";
  };
  return {
    nav: vis(".nav"), hero: vis(".hero"), form: vis("#tool > form"), steps: vis("#tool > .steps-inline"),
    privacyPanel: vis("#tool > .privacy-panel"), stage: vis("#tool > .stage-panel"),
    tabs: vis(".tabs"), reportFoot: vis(".report-foot"), report: vis(".report"),
    printHead: vis(".print-head"),
    panels: [...document.querySelectorAll(".tab-panel")].length,
    disclosureOpen: getComputedStyle(document.querySelector(".disclosure-body") || document.body).visibility,
    bg: getComputedStyle(document.body).backgroundColor,
  };
});
console.log("PRINT_AUDIT", JSON.stringify(audit));
await p.pdf({ path: "/downloads/shots6/report-print.pdf", format: "A4", printBackground: true, margin: { top: "14mm", bottom: "14mm", left: "12mm", right: "12mm" } });
await p.emulateMediaType("screen");
await b.close();
console.log("pdf written");
