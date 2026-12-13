import puppeteer from "puppeteer-core";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const axeSource = readFileSync(join(process.cwd(), "node_modules/axe-core/axe.min.js"), "utf8");
const jobText = readFileSync(join(process.cwd(), "tests/fixtures/job.txt"), "utf8");
const cvPath = join(process.cwd(), "tests/fixtures/cv.pdf");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = process.env.BASE;
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-dev-shm-usage"] });
async function axeRun(page, label) {
  await page.evaluate(axeSource);
  const res = await page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } });
    return r.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(" ")), msg: v.nodes[0]?.any?.[0]?.message?.slice(0,140) }));
  });
  console.log(label, JSON.stringify(res));
}
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 950 });
await p.goto(BASE + "/", { waitUntil: "networkidle0" });
await sleep(1200);
await axeRun(p, "HOME_1440");
await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
await sleep(600);
await axeRun(p, "HOME_390");
await p.setViewport({ width: 1440, height: 950 });
await sleep(400);
await (await p.$("#cv-input")).uploadFile(cvPath);
await p.type("#job-title", "Bioinformatics Scientist");
await p.type("#job-description", jobText);
await p.click('button[type="submit"]');
await p.waitForFunction(() => document.querySelector(".report"), { timeout: 90000 });
await sleep(3000);
await axeRun(p, "REPORT_1440");
await b.close();
