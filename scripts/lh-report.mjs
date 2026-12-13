import { startFlow } from "lighthouse";
import puppeteer from "puppeteer-core";
import { readFileSync } from "node:fs";

const BASE = process.env.BASE;
const jobText = readFileSync("/downloads/careeros/tests/fixtures/job.txt", "utf8");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: "new",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const page = await browser.newPage();
await page.setViewport({ width: 412, height: 823, isMobile: true, hasTouch: true });
const client = await page.target().createCDPSession();

const flow = await startFlow(page, {
  name: "CareerOS report",
  configContext: { settingsOverrides: { onlyCategories: ["accessibility", "best-practices"] } },
});

await flow.navigate(`${BASE}/#tool`, { stepName: "Tool" });

await client.send("Network.enable");
await client.send("Network.emulateNetworkConditions", {
  offline: false,
  latency: 150,
  downloadThroughput: (1638.4 * 1024) / 8,
  uploadThroughput: (675 * 1024) / 8,
});
await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });

await page.evaluate(() => {
  window.__m = { lcp: 0, cls: 0, tbt: 0 };
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) window.__m.lcp = Math.max(window.__m.lcp, entry.startTime);
  }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__m.cls += entry.value;
  }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) window.__m.tbt += Math.max(0, entry.duration - 50);
  }).observe({ type: "longtask", buffered: true });
});

await page.evaluate(() => document.querySelector("#tool")?.scrollIntoView());
await (await page.$("#cv-input")).uploadFile("/downloads/careeros/tests/fixtures/cv.pdf");
await page.type("#job-title", "Bioinformatics Scientist");
await page.type("#job-description", jobText);
await page.click('button[type="submit"]');
await page.waitForFunction(() => document.querySelector(".report") && !document.querySelector(".stage-panel"), { timeout: 90000 });
await sleep(2500);
const metrics = await page.evaluate(() => ({
  lcp: Math.round(window.__m.lcp),
  cls: Number(window.__m.cls.toFixed(4)),
  tbt: Math.round(window.__m.tbt),
}));

await flow.snapshot({ stepName: "Report" });
const result = await flow.createFlowResult();
const steps = result.steps.filter((s) => s.lhr);
const lhr = steps[steps.length - 1].lhr;
const a11yFails = lhr.categories.accessibility.auditRefs
  .filter((ref) => lhr.audits[ref.id] && lhr.audits[ref.id].score !== null && lhr.audits[ref.id].score < 1)
  .map((ref) => ref.id);
const bpFails = lhr.categories["best-practices"].auditRefs
  .filter((ref) => lhr.audits[ref.id] && lhr.audits[ref.id].score !== null && lhr.audits[ref.id].score < 1)
  .map((ref) => ref.id);
console.log("REPORT_LH", JSON.stringify({
  a11y: Math.round(lhr.categories.accessibility.score * 100),
  bp: Math.round(lhr.categories["best-practices"].score * 100),
  a11yFails,
  bpFails,
  throttledMetrics: metrics,
}));
await browser.close();
