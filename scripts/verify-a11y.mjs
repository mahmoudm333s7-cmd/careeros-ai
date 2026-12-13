import puppeteer from "puppeteer-core";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.BASE ?? "http://127.0.0.1:3000";
const OUT = "/downloads/shots3";
const jobText = readFileSync(join(process.cwd(), "tests/fixtures/job.txt"), "utf8");
const weakCv = join(process.cwd(), "tests/fixtures/weak-cv.txt");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: "new",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

const MEASURE = () => {
  const lum = (rgb) => {
    const [r, g, b] = rgb.match(/[\d.]+/g).slice(0, 3).map(Number).map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100;
  };
  const behind = (el) => {
    let n = el;
    while (n && n !== document.documentElement) {
      const bg = getComputedStyle(n).backgroundColor;
      if (bg && !bg.includes("rgba(0, 0, 0, 0)") && !bg.includes("transparent")) return bg;
      n = n.parentElement;
    }
    return getComputedStyle(document.body).backgroundColor;
  };
  const out = { borders: {}, muted: {}, targets: {}, anchors: {} };
  for (const [name, sel] of Object.entries({
    textarea: "#job-description",
    drop: ".drop",
    secondaryBtn: ".btn-secondary",
  })) {
    const el = document.querySelector(sel);
    if (!el) { out.borders[name] = "missing"; continue; }
    const cs = getComputedStyle(el);
    const border = cs.borderTopColor;
    const back = behind(el);
    const own = cs.backgroundColor.includes("rgba(0, 0, 0, 0)") ? back : cs.backgroundColor;
    out.borders[name] = { border, behind: back, ratio: ratio(border, back), ownBg: own, ownRatio: ratio(border, own) };
  }
  for (const [name, sel] of Object.entries({
    paperSub: ".paper-sub",
    paperTag: ".paper-tag",
    dimLine: ".paper-line.dim",
    caption: ".sample-caption",
    lineNote: ".line-note",
  })) {
    const el = document.querySelector(sel);
    if (!el) { out.muted[name] = "missing"; continue; }
    const cs = getComputedStyle(el);
    out.muted[name] = { color: cs.color, behind: behind(el), ratio: ratio(cs.color, behind(el)), size: cs.fontSize };
  }
  const coarse = matchMedia("(pointer: coarse)").matches;
  const small = window.innerWidth < 1024;
  const min = coarse || small ? 44 : 24;
  const offenders = [];
  for (const el of document.querySelectorAll('a,button,input,select,textarea,[role="button"],summary')) {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) continue;
    if (el.tagName === "A" && el.closest("p")) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    if (r.width + 0.5 < min || r.height + 0.5 < min) {
      offenders.push({ tag: el.tagName, id: el.id, cls: String(el.className).slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) });
    }
  }
  out.targets = { min, coarse, count: offenders.length, offenders: offenders.slice(0, 12) };
  const header = document.querySelector("header");
  out.anchors = {
    headerH: header ? Math.round(header.getBoundingClientRect().height) : null,
    sampleTop: Math.round(document.querySelector("#sample")?.getBoundingClientRect().top ?? -1),
    toolTop: Math.round(document.querySelector("#tool")?.getBoundingClientRect().top ?? -1),
    scrollMargin: getComputedStyle(document.querySelector("#sample")).scrollMarginTop,
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
  return out;
};

async function heroAndSample(width, height, tag, mobile) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  await page.goto(BASE + "/#sample", { waitUntil: "networkidle0" });
  await sleep(1800);
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(500);
  await page.screenshot({ path: join(OUT, `hero-${tag}.png`) });
  const sample = await page.$(".sample-figure");
  if (sample) await sample.screenshot({ path: join(OUT, `sample-${tag}.png`) });
  const m = await page.evaluate(MEASURE);
  console.log(tag, "MEASURE", JSON.stringify(m));
  // anchor behaviour: jump to #tool and see where it lands
  await page.evaluate(() => { location.hash = "#tool"; });
  await sleep(900);
  const a = await page.evaluate(() => ({
    headerH: Math.round(document.querySelector("header").getBoundingClientRect().height),
    toolTop: Math.round(document.querySelector("#tool").getBoundingClientRect().top),
  }));
  console.log(tag, "ANCHOR", JSON.stringify(a));
  await page.close();
}

async function reportWithAiBlocked(tag, width, height, mobile) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  await page.setRequestInterception(true);
  page.on("request", (req) => (req.url().includes("/api/explain") ? req.abort() : req.continue()));
  await page.goto(BASE + "/#tool", { waitUntil: "networkidle0" });
  await sleep(600);
  await (await page.$("#cv-input")).uploadFile(weakCv);
  await page.type("#job-title", "Bioinformatics Scientist");
  await page.type("#job-description", jobText);
  await page.click('button[type="submit"]');
  await page.waitForFunction(() => document.querySelector(".report"), { timeout: 90000 });
  await sleep(2500);
  const info = await page.evaluate(() => ({
    score: document.querySelector(".score-value")?.textContent,
    phNotes: document.querySelectorAll(".ph-note").length,
    phMarks: document.querySelectorAll("mark.ph").length,
    whyNotes: document.querySelectorAll(".why-note").length,
    aiCopy: [...document.querySelectorAll(".label-ai, .alert, .ai-note")].map((e) => e.textContent?.trim().slice(0, 120)).slice(0, 4),
    hasAiText: /AI review unavailable|AI review is unavailable/i.test(document.body.textContent || ""),
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }));
  console.log(tag, "REPORT", JSON.stringify(info));
  await page.evaluate(() => document.querySelector(".report")?.scrollIntoView());
  await sleep(500);
  await page.screenshot({ path: join(OUT, `report-${tag}.png`), fullPage: true });
  await page.close();
}

await heroAndSample(1440, 950, "1440", false);
await heroAndSample(390, 844, "390", true);
await reportWithAiBlocked("1440", 1440, 950, false);
await reportWithAiBlocked("390", 390, 844, true);
await browser.close();
console.log("done");
