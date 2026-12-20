// Screenshots of every page at 375 and 1440 px, in English and Hindi, plus the states that matter (confirm not ready and
// ready, a cash result and a no-cash result, the counter card, the letter, the tracker). Saved to web/audit-shots/ (git-ignored).
// Nothing leaves the machine: the page runs against the local build. Usage: node scripts/shots.mjs [--only <part of a name>]
import puppeteer from "puppeteer-core";
import { mkdirSync, readFileSync } from "node:fs";
import { buildAndServe, findBrowser, openPage, setText, pasteSample } from "./design-audit.mjs";

const out = "web/audit-shots";
mkdirSync(out, { recursive: true });
const only = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : "";
const served = await buildAndServe();
const browser = await puppeteer.launch({ executablePath: findBrowser(), headless: true, args: ["--no-sandbox"] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const replayId = JSON.parse(readFileSync("data/replays.json", "utf8")).days[0].id;

async function heroClaim(page, base, contact = true) {
  await page.goto(base + "/paste", { waitUntil: "load" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "load" });
  await page.click(".link-action");
  await page.click(".pp__go:not([disabled])");
  await page.waitForFunction(() => location.pathname === "/check");
  if (contact) { await page.waitForSelector(".choice__opt"); await page.click(".choice__opt"); }
}
async function toResult(page, base) {
  await heroClaim(page, base);
  await page.waitForSelector(".confirm__side .btn:not([disabled])");
  await page.click(".confirm__side .btn:not([disabled])");
  await page.waitForFunction(() => location.pathname === "/result");
}

const shots = [
  ["home", async (p, b) => void (await p.goto(b + "/", { waitUntil: "load" }))],
  ["paste", async (p, b) => void (await p.goto(b + "/paste", { waitUntil: "load" }))],
  ["paste-filled", async (p, b) => { await p.goto(b + "/paste", { waitUntil: "load" }); await p.click(".link-action"); }],
  ["confirm-not-ready", async (p, b) => heroClaim(p, b, false)],
  ["confirm-ready", async (p, b) => heroClaim(p, b, true)],
  ["result-cash", toResult],
  ["result-no-cash", async (p, b) => { await pasteSample(p, b, 1, true); }],
  ["counter", async (p, b) => { await toResult(p, b); await p.goto(b + "/card", { waitUntil: "load" }); }],
  ["letter", async (p, b) => { await toResult(p, b); await p.goto(b + "/claim", { waitUntil: "load" }); await setText(p, "#f-name", "Priya Sharma"); }],
  ["reply", async (p, b) => { await toResult(p, b); await p.goto(b + "/reply", { waitUntil: "load" }); }],
  ["tracker", async (p, b) => { await toResult(p, b); await p.goto(b + "/claim", { waitUntil: "load" }); await setText(p, "#f-name", "Priya Sharma"); await p.evaluate(() => { const bs = [...document.querySelectorAll(".actions button.btn--secondary:not([disabled])")]; bs[bs.length - 1].click(); }); await p.waitForFunction(() => location.pathname === "/follow-up"); }],
  ["how", async (p, b) => void (await p.goto(b + "/how", { waitUntil: "load" }))],
  ["privacy", async (p, b) => void (await p.goto(b + "/privacy", { waitUntil: "load" }))],
  ["days", async (p, b) => void (await p.goto(b + "/days", { waitUntil: "load" }))],
  ["day", async (p, b) => void (await p.goto(b + "/days/" + replayId, { waitUntil: "load" }))],
  ["404", async (p, b) => void (await p.goto(b + "/nowhere", { waitUntil: "load" }))],
];

try {
  for (const lang of ["en", "hi"])
    for (const width of [375, 1440]) {
      for (const [name, run] of shots) {
        if (only && !name.includes(only)) continue;
        const problems = [];
        const page = await openPage(browser, served.base, lang, width, problems);
        try {
          await run(page, served.base);
          await wait(500);
          await page.screenshot({ path: `${out}/${name}-${lang}-${width}.png`, fullPage: true });
          const errs = problems.filter((x) => x.rule === "page-error");
          if (errs.length) console.log(`${name} ${lang}/${width}: ${errs.map((e) => e.detail).join(" | ")}`);
        } catch (e) {
          console.log(`${name} ${lang}/${width}: FAILED ${e.message}`);
        }
        await page.close();
      }
    }
} finally {
  await browser.close();
  served.close?.();
}
console.log("screenshots in", out);
