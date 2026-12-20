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

const MARK = (size) => `<svg width="${size}" height="${size}" viewBox="0 0 48 48"><path d="M13 0h22a13 13 0 0 1 13 13v6a4 4 0 0 0 0 8v8a13 13 0 0 1-13 13H13A13 13 0 0 1 0 35v-8a4 4 0 0 0 0-8v-6A13 13 0 0 1 13 0Z" fill="${c.sky}"/><path d="M42 8v32" stroke="#fff" stroke-opacity=".5" stroke-width="1.6" stroke-dasharray="1.2 3" stroke-linecap="round"/><path d="M14.5 38V10.5H25a9 9 0 0 1 0 18H14.5" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path transform="translate(26 22) scale(.84) translate(-26 -22)" d="M32 15.5 20.5 21l4.6 2.3.7 5.4 2.6-3.7 4.4 1.8z" fill="#f5b82e"/></svg>`;
const fonts = `@font-face{font-family:Inter;src:url(data:font/woff2;base64,${inter}) format("woff2");font-weight:100 900}
@font-face{font-family:Bricolage;src:url(data:font/woff2;base64,${brico}) format("woff2");font-weight:200 800}`;

const og = `<!doctype html><meta charset="utf-8"><style>${fonts}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:${c.canvas};color:${c.ink};font-family:Inter,sans-serif;position:relative}
.brand{position:absolute;left:72px;top:36px;display:flex;align-items:center;gap:16px;font:700 56px Bricolage}
.pass{position:absolute;left:150px;top:150px;width:900px;height:380px;background:#fff;border-radius:16px;box-shadow:0 24px 48px -24px rgba(199,56,69,.35);overflow:hidden;border:1px solid ${c.line}}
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
<div class="brand">${MARK(88)}Praapya</div>
<div class="pass"><div class="top"><div><div class="al">IndiGo 6E 2417</div><div class="route">DEL <span>✈</span> BOM</div></div><div class="chip">Cancelled</div></div>
<div class="perf"></div>
<div class="stub"><div class="amt">Refund + up to ₹10,000</div><div class="cond">If the reason is the airline’s</div></div></div>`;

const icon = (size) => `<!doctype html><meta charset="utf-8"><style>*{margin:0}body{width:${size}px;height:${size}px;background:${c.canvas};display:grid;place-items:center}</style>${MARK(Math.round(size * 0.9))}`;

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
  await shot(icon(180), 180, 180, "web/public/apple-touch-icon.png");
  await shot(icon(512), 512, 512, "web/public/icon-512.png");
} finally {
  await browser.close();
}
