// The look the build holds to: rounded corners and soft shadows that come from the tokens, one 400 ms tear, an
// opening scene that plays once and can be skipped, and no motion for people who ask for less. These read the real
// stylesheets, so a stray shadow or a sharp new corner added later fails here.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "../web/src/strings/en";
import { hi } from "../web/src/strings/hi";

const SRC = "web/src";
const cssFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? cssFiles(join(dir, e.name)) : e.name.endsWith(".css") ? [join(dir, e.name)] : []));
const css = (f: string) => readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
// The landing intro's stylesheet is the finished animation, copied unchanged from design/praapya-landing-intro.html
// (see "the landing intro" below), so it keeps the file's own shadow and corners.
const files = cssFiles(SRC).filter((f) => !f.endsWith("intro.css"));

describe("one look: signage colours, one 10px corner, no shadows, sentence case", () => {
  const tokens = css(join(SRC, "tokens.css"));
  it("the palette is the one asked for, in one file", () => {
    const want: Record<string, string> = { "--ink": "#101820", "--yellow": "#ffc72c", "--paper": "#f7f7f4", "--surface": "#ffffff", "--rule-green": "#1e7b4f", "--cancel-red": "#c8372d", "--muted": "#5b636b", "--border": "#e3e4e0" };
    for (const [name, value] of Object.entries(want)) expect(tokens, name).toMatch(new RegExp(`${name}:\\s*${value};`));
    // No other stylesheet defines a colour of its own: a hex colour appears only in tokens.css (and the intro file, if it is still there).
    for (const f of files.filter((x) => !x.endsWith("tokens.css"))) expect(css(f), f).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
  it("one radius, 10px, and no shadow token", () => {
    for (const name of ["--radius", "--radius-lg", "--radius-xl", "--radius-pill"]) expect(tokens, name).toMatch(new RegExp(`${name}:\\s*10px;`));
    for (const name of ["--shadow-card", "--shadow-soft"]) expect(tokens, name).toMatch(new RegExp(`${name}:\\s*none;`));
  });
  it("no stylesheet casts a shadow", () => {
    for (const f of files) expect(/box-shadow|text-shadow|drop-shadow/.test(css(f)), `${f} has a shadow`).toBe(false);
  });
  it("a corner is the token, a circle or square", () => {
    for (const f of files) {
      for (const m of css(f).matchAll(/border-radius\s*:\s*([^;]+);/g)) {
        const parts = m[1]!.trim().match(/var\([^)]*\)|\S+/g) ?? [];
        expect(parts.every((p) => p === "0" || p === "50%" || /^var\(--radius[a-z-]*\)$/.test(p) || p === "4px"), `${f}: border-radius ${m[1]}`).toBe(true);
      }
    }
  });
  it("sentence case: all caps and letter-spaced eyebrows exist only on the flap board", () => {
    for (const f of files.filter((x) => !x.endsWith("board.css"))) {
      const c = css(f);
      expect(c, `${f} uppercases`).not.toMatch(/text-transform\s*:\s*uppercase/);
      expect(c, `${f} letter-spaces`).not.toMatch(/letter-spacing\s*:\s*0?\.\d/);
    }
  });
  it("no text under 14px in any stylesheet", () => {
    for (const f of files) for (const m of css(f).matchAll(/font-size\s*:\s*(\d+(?:\.\d+)?)px/g)) expect(Number(m[1]), `${f}: font-size ${m[1]}px`).toBeGreaterThanOrEqual(14);
  });
  it("the fonts: Inter for body, Mukta for Devanagari, Archivo semi-condensed 700 for headlines, all self-hosted", () => {
    const main = readFileSync(join(SRC, "main.tsx"), "utf8");
    for (const pkg of ["@fontsource-variable/inter", "@fontsource-variable/archivo", "@fontsource/mukta"]) expect(main).toContain(pkg);
    expect(tokens).toMatch(/--font-heading:\s*"Archivo Variable"/);
    expect(css(join(SRC, "base.css"))).toMatch(/font-stretch:\s*87\.5%/);
    expect(tokens).toMatch(/--t-body:\s*16px/);
    expect(tokens).toMatch(/--lh-body:\s*1\.5;/);
  });
  it("buttons: primary ink with yellow text, secondary a 1px ink outline, 48px, disabled at 55%", () => {
    const ui = css(join(SRC, "ui/ui.css"));
    expect(ui).toMatch(/\.btn--primary[^{]*\{[^}]*background:\s*var\(--ink\);[^}]*color:\s*var\(--yellow\)/);
    expect(ui).toMatch(/\.btn--secondary\s*\{[^}]*border-color:\s*var\(--ink\)/);
    expect(ui).toMatch(/\.btn:disabled[^{]*\{[^}]*opacity:\s*0\.55/);
    expect(tokens).toMatch(/--button-h:\s*48px/);
  });
  it("the counter card has no hazard stripes", () => {
    for (const f of files) expect(css(f), f).not.toMatch(/repeating-linear-gradient/);
    expect(readFileSync(join(SRC, "ui/CounterCard.tsx"), "utf8")).not.toContain("card__edge");
  });
});

describe("the result page has one decorative thing: the board", () => {
  const result = readFileSync(join(SRC, "screens/Result.tsx"), "utf8");
  it("has no pass, stub, barcode or tear: the stub and its CSS are gone, and the card opens by a plain navigation", () => {
    expect(result).not.toMatch(/<Pass|tearing|setTorn|startViewTransition/);
    expect(() => readFileSync(join(SRC, "ui/Pass.tsx"), "utf8")).toThrow();
    expect(() => readFileSync(join(SRC, "ui/pass.css"), "utf8")).toThrow();
    expect(result).toContain('navigate("/card")');
  });
});

describe("motion", () => {
  it("reduced motion turns every animation and transition off", () => {
    expect(css(join(SRC, "base.css"))).toMatch(/prefers-reduced-motion:\s*reduce\)[\s\S]*animation:\s*none !important[\s\S]*transition:\s*none !important/);
  });

  it("the page has no animation of its own except the board's flap and the opening scene", () => {
    const names = new Set<string>();
    for (const f of cssFiles(SRC)) for (const m of css(f).matchAll(/@keyframes\s+([\w-]+)/g)) names.add(m[1]!);
    expect([...names].sort()).toEqual(["flap", "icam", "icap", "iflip1", "iflip2", "iout", "parm", "pdash", "pdust", "plamp", "ppitch", "prun", "pshd", "pspd", "tick"]);
  });
});

describe("the landing intro", () => {
  const intro = readFileSync(join(SRC, "ui/Intro.tsx"), "utf8");
  const scene = readFileSync(join(SRC, "ui/introScene.ts"), "utf8").replace(/\r\n/g, "\n");
  const mine = readFileSync(join(SRC, "ui/intro.css"), "utf8");
  const reference = readFileSync("design/praapya-landing-intro.html", "utf8").replace(/\r\n/g, "\n");
  const squash = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").trim();

  it("its CSS is the reference file's own, apart from the two named edits", () => {
    const ref = reference.match(/<style>([\s\S]*?)<\/style>/)![1]!.replace("body{margin:0;background:#F6F2EA;font-family:Inter,sans-serif}", "");
    const expected = squash(ref.replaceAll("Inter,Mukta,sans-serif", "var(--font-body)").replace(".root.hi .icap", 'html[lang="hi"] .icap'));
    const tail = "/* ---- this app, not the file";
    const body = squash(mine.slice(0, mine.indexOf(tail)));
    expect(body).toBe(expected);
    expect(squash(mine.slice(mine.indexOf(tail)))).toBe(".intro{font-variant-numeric:normal;line-height:normal}".replace(/\s+/g, " "));
  });

  it("every animation lasts 6.6 s and the overlay is fixed over the page at z-index 9999", () => {
    expect(mine).toMatch(/\.intro\{position:fixed;z-index:9999;inset:0;/);
    const durations = [...mine.matchAll(/animation:\s*(\w+) ([\d.]+m?s)/g)].filter((m) => ["iout", "prun", "ppitch", "pdash", "pspd", "parm", "pshd", "pdust", "iflip1", "iflip2", "icap", "icam"].includes(m[1]!));
    expect(durations.length).toBeGreaterThanOrEqual(12);
    for (const m of durations) expect(m[2], m[1]).toBe("6.6s");
  });

  it("its scene is the reference file's own SVG", () => {
    const ref = reference.replace(/\r\n/g, "\n").match(/(<svg class="iscene".*?<\/svg>)/s)![1]!;
    const mineSvg = scene.match(/`([\s\S]*)`/)![1]!;
    expect(mineSvg).toBe(ref);
  });

  it("is not rendered for reduced motion, removes itself on iout or after 7 s, and can be skipped", () => {
    expect(intro).toMatch(/!prefersReducedMotion\(\)/);
    expect(mine).toMatch(/@media \(prefers-reduced-motion:reduce\)\{\.intro\{display:none\}\}/);
    expect(intro).toMatch(/e\.animationName === "iout"/);
    expect(intro).toMatch(/FALLBACK_MS = 7000/);
    expect(intro).toMatch(/id="intro-skip" onClick=\{onDone\}/);
  });

  it("plays on the landing route only, once per session (sessionStorage, never localStorage), and at twice the file's speed", () => {
    const start = readFileSync(join(SRC, "screens/Start.tsx"), "utf8");
    expect(start).toMatch(/useLocation\(\)\.pathname === "\/"/);
    expect(start).toMatch(/\{intro && onLanding && <Intro/);
    expect(intro).toMatch(/sessionStorage\.getItem\(SEEN_KEY\) === "1"/);
    expect(intro).toMatch(/sessionStorage\.setItem\(SEEN_KEY, "1"\)/);
    expect(intro).not.toMatch(/localStorage/);
    expect(intro).toMatch(/INTRO_RATE = 2/);
    expect(intro).toMatch(/a\.playbackRate = INTRO_RATE/);
    expect(mine).toContain("6.6s"); // the file's own timings are untouched: the speed-up is in the browser's animation API
  });

  it("its only text is the app's strings, in both languages, and the scene has none", () => {
    expect(scene).not.toMatch(/<text|<tspan/);
    for (const key of ["flight", "onTime", "cancelled", "skip", "caption", "label"]) {
      expect(intro).toMatch(new RegExp(`t\\.${key}\\b`));
    }
    expect(Object.keys(hi.start.intro).sort()).toEqual(Object.keys(en.start.intro).sort());
  });
});
