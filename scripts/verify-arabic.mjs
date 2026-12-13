import puppeteer from "puppeteer-core";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = process.env.BASE ?? "http://127.0.0.1:3000";
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 950 });
await p.goto(BASE + "/", { waitUntil: "networkidle0" });
const before = await p.evaluate(() => ({ lang: document.documentElement.lang, dir: document.documentElement.dir, h1: document.querySelector("h1")?.textContent?.slice(0, 40), toggle: document.querySelector(".lang-toggle")?.textContent?.trim() }));
await p.click(".lang-toggle");
await sleep(2500);
const after = await p.evaluate(() => ({
  lang: document.documentElement.lang,
  dir: document.documentElement.dir,
  h1: document.querySelector("h1")?.textContent?.slice(0, 60),
  cta: document.querySelector(".hero-actions .btn")?.textContent,
  nav: [...document.querySelectorAll(".nav-links a")].map((a) => a.textContent).slice(0, 5),
  overflow: document.documentElement.scrollWidth - window.innerWidth,
  cookie: document.cookie.includes("careeros_lang=ar"),
  stored: localStorage.getItem("careeros_lang"),
  fontFamily: getComputedStyle(document.body).fontFamily.slice(0, 60),
}));
console.log("BEFORE", JSON.stringify(before));
console.log("AFTER", JSON.stringify(after));
await p.screenshot({ path: "/downloads/shots7/arabic-1440.png" });
await p.reload({ waitUntil: "networkidle0" });
await sleep(800);
console.log("AFTER_RELOAD", JSON.stringify(await p.evaluate(() => ({ lang: document.documentElement.lang, dir: document.documentElement.dir, h1: document.querySelector("h1")?.textContent?.slice(0, 40) }))));
await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
await sleep(600);
console.log("MOBILE", JSON.stringify(await p.evaluate(() => ({ dir: document.documentElement.dir, overflow: document.documentElement.scrollWidth - window.innerWidth }))));
await p.screenshot({ path: "/downloads/shots7/arabic-390.png" });
await b.close();
