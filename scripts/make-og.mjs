// Draws the three pictures of the site: web/public/og.png (1200 x 630, the picture a shared link shows),
// web/public/apple-touch-icon.png (180 x 180) and web/public/icon-512.png. Run: node scripts/make-og.mjs
// It needs Chrome (or Edge, Brave, Chromium; set CHROME_PATH). The pass says what the rules let a person ask for, with its
// condition: "Refund + up to ₹10,000" and "If the reason is the airline's".
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const candidates = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);
const executablePath = candidates.find((p) => existsSync(p));
if (!executablePath) {
  console.error("No browser found. Set CHROME_PATH to a Chrome, Edge or Chromium executable.");
  process.exit(1);
}
const b64 = (p) => readFileSync(resolve(root, p)).toString("base64");
const inter = b64("web/node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2");
const brico = b64("web/node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2");
const tokens = readFileSync(resolve(root, "web/src/tokens.css"), "utf8");
const tok = (name) => tokens.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`))[1];
const c = Object.fromEntries(["canvas", "ink", "muted", "line", "sky", "sky-tint", "marigold", "lilac", "lilac-tint", "coral", "coral-tint"].map((n) => [n, tok(`--${n}`)]));

const MARK = (size) => `<svg width="${size}" height="${size}" viewBox="0 0 36 36"><path d="M10 0h16a10 10 0 0 1 10 10v5.5a2.5 2.5 0 0 0 0 5V26a10 10 0 0 1-10 10H10A10 10 0 0 1 0 26v-5.5a2.5 2.5 0 0 0 0-5V10A10 10 0 0 1 10 0Z" fill="${c.sky}"/><text x="18" y="25.5" text-anchor="middle" font-size="21" font-weight="700" fill="#fff" font-family="Bricolage">P</text></svg>`;
const fonts = `@font-face{font-family:Inter;src:url(data:font/woff2;base64,${inter}) format("woff2");font-weight:100 900}
@font-face{font-family:Bricolage;src:url(data:font/woff2;base64,${brico}) format("woff2");font-weight:200 800}`;

const og = `<!doctype html><meta charset="utf-8"><style>${fonts}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:${c.canvas};color:${c.ink};font-family:Inter,sans-serif;position:relative}
.brand{position:absolute;left:72px;top:56px;display:flex;align-items:center;gap:16px;font:700 40px Bricolage}
.pass{position:absolute;left:150px;top:150px;width:900px;height:380px;background:#fff;border-radius:16px;box-shadow:0 24px 48px -24px rgba(37,86,217,.35);overflow:hidden;border:1px solid ${c.line}}
.top{height:150px;background:${c["sky-tint"]};padding:28px 40px;display:flex;justify-content:space-between}
.top .al{font:600 28px Bricolage}
.route{display:flex;align-items:center;gap:22px;margin-top:10px;font:700 54px Bricolage;letter-spacing:-.02em}
.route span{font:400 44px Inter;color:${c.sky}}
.chip{align-self:flex-start;background:${c["coral-tint"]};color:${c.coral};font-weight:600;font-size:22px;padding:6px 16px;border-radius:999px}
.perf{position:absolute;left:0;right:0;top:150px;height:0;border-top:3px dashed ${c.line}}
.perf::before,.perf::after{content:"";position:absolute;top:-21px;width:40px;height:40px;border-radius:50%;background:#fff;border:1px solid ${c.line}}
.perf::before{left:-21px}.perf::after{right:-21px}
.stub{position:absolute;top:170px;left:40px;right:40px}
.amt{font:700 72px Bricolage;color:${c.marigold};font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.cond{display:inline-block;margin-top:14px;background:${c["lilac-tint"]};color:${c.lilac};font-weight:600;font-size:26px;padding:8px 20px;border-radius:999px}
</style>
<div class="brand">${MARK(56)}Praapya</div>
<div class="pass"><div class="top"><div><div class="al">IndiGo 6E 2417</div><div class="route">DEL <span>✈</span> BOM</div></div><div class="chip">Cancelled</div></div>
<div class="perf"></div>
<div class="stub"><div class="amt">Refund + up to ₹10,000</div><div class="cond">If the reason is the airline’s</div></div></div>`;

const icon = (size, radius) => `<!doctype html><meta charset="utf-8"><style>${fonts}*{margin:0}body{width:${size}px;height:${size}px;background:${c.sky};border-radius:${radius}px;display:grid;place-items:center;color:#fff;font:700 ${Math.round(size * 0.62)}px Bricolage;padding-bottom:${Math.round(size * 0.04)}px}</style>P`;

const browser = await puppeteer.launch({ executablePath, headless: true });
try {
  const page = await browser.newPage();
  const shot = async (html, w, h, file, omitBackground = false) => {
    await page.setViewport({ width: w, height: h });
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: resolve(root, file), type: "png", omitBackground });
    console.log("wrote", file);
  };
  await shot(og, 1200, 630, "web/public/og.png");
  await shot(icon(180, 0), 180, 180, "web/public/apple-touch-icon.png");
  await shot(icon(512, 0), 512, 512, "web/public/icon-512.png");
} finally {
  await browser.close();
}
