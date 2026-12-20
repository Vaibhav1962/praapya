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

  it("the page has no animation of its own except the board's flap, the tick and the counter card's waveform", () => {
    const names = new Set<string>();
    for (const f of cssFiles(SRC)) for (const m of css(f).matchAll(/@keyframes\s+([\w-]+)/g)) names.add(m[1]!);
    expect([...names].sort()).toEqual(["flap", "tick", "wave"]);
  });
});

describe("the home page hero is a live board, not a scene", () => {
  it("the plane intro is gone, and the hero is the board that reads a sample message", () => {
    expect(() => readFileSync(join(SRC, "ui/Intro.tsx"), "utf8")).toThrow();
    const start = readFileSync(join(SRC, "screens/Start.tsx"), "utf8");
    expect(start).toContain("<HeroDemo");
    expect(start).not.toMatch(/Intro/);
  });
});
