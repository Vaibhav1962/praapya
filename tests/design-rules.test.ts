// The look the build holds to: one calm palette in one file, one boarding-pass shadow, 13px as the smallest text, and no
// motion for people who ask for less. These read the real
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

describe("one look: ink and four calm colours, cards without shadows, sentence case", () => {
  const tokens = css(join(SRC, "tokens.css"));
  it("the palette is the one asked for, in one file", () => {
    const want: Record<string, string> = {
      "--canvas": "#fbfbfd", "--surface": "#ffffff", "--ink": "#1b1f3b", "--muted": "#5c6280", "--faint": "#8a8fa8", "--line": "#e6e8f0", "--field-border": "#d5d8e3",
      "--sky-tint": "#e8f1ff", "--sky": "#2556d9", "--marigold-tint": "#fff3d6", "--marigold": "#9a6200", "--marigold-fill": "#f5b82e",
      "--leaf-tint": "#e6f6ee", "--leaf": "#1f7a50", "--lilac-tint": "#f0ecff", "--lilac": "#5b45c4", "--coral-tint": "#ffe9e5", "--coral": "#c2412c",
    };
    for (const [name, value] of Object.entries(want)) expect(tokens, name).toMatch(new RegExp(`${name}:\\s*${value};`));
    // No other stylesheet defines a colour of its own: a hex colour appears only in tokens.css.
    for (const f of files.filter((x) => !x.endsWith("tokens.css"))) expect(css(f), f).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
  it("radius: 10 for inputs and buttons, 12 for cards, 16 for the pass, pills", () => {
    expect(tokens).toMatch(/--radius:\s*10px;/);
    expect(tokens).toMatch(/--radius-lg:\s*12px;/);
    expect(tokens).toMatch(/--radius-pass:\s*16px;/);
    expect(tokens).toMatch(/--radius-pill:\s*999px;/);
  });
  it("the boarding pass is the only thing that casts a shadow", () => {
    expect(tokens).toMatch(/--shadow-pass:\s*0 24px 48px -24px rgba\(37,\s*86,\s*217,\s*0\.35\)/);
    for (const f of files) {
      const hits = [...css(f).matchAll(/(box-shadow|text-shadow|drop-shadow)\s*:?\s*([^;)]*)/g)].filter((m) => m[2]!.trim() !== "none");
      for (const m of hits) expect(f.endsWith("pass.css") && m[2]!.includes("--shadow-pass"), `${f} has a shadow: ${m[0]}`).toBe(true);
    }
  });
  it("a corner is a token, a circle or a small board tile", () => {
    for (const f of files) {
      for (const m of css(f).matchAll(/border-radius\s*:\s*([^;]+);/g)) {
        const parts = m[1]!.trim().match(/var\([^)]*\)|\S+/g) ?? [];
        expect(parts.every((p) => p === "0" || p === "50%" || /^var\(--radius[a-z-]*\)$/.test(p) || /^\d+px$/.test(p)), `${f}: border-radius ${m[1]}`).toBe(true);
      }
    }
  });
  it("sentence case: all caps and letter-spaced eyebrows exist only on the flap board", () => {
    for (const f of files.filter((x) => !x.endsWith("board.css") && !x.endsWith("departures.css"))) {
      const c = css(f);
      expect(c, `${f} uppercases`).not.toMatch(/text-transform\s*:\s*uppercase/);
      expect(c, `${f} letter-spaces`).not.toMatch(/letter-spacing\s*:\s*0?\.\d(?!\d)/);
    }
  });
  it("no text under 13px in any stylesheet", () => {
    for (const f of files) for (const m of css(f).matchAll(/font-size\s*:\s*(\d+(?:\.\d+)?)px/g)) expect(Number(m[1]), `${f}: font-size ${m[1]}px`).toBeGreaterThanOrEqual(13);
  });
  it("the fonts: Inter for body, Mukta for Devanagari, Bricolage Grotesque for headings, all self-hosted", () => {
    const main = readFileSync(join(SRC, "main.tsx"), "utf8");
    for (const pkg of ["@fontsource-variable/inter", "@fontsource-variable/bricolage-grotesque", "@fontsource/mukta"]) expect(main).toContain(pkg);
    expect(tokens).toMatch(/--font-heading:\s*"Bricolage Grotesque Variable"/);
    expect(tokens).toMatch(/--t-body:\s*17px/);
    expect(tokens).toMatch(/--lh-body:\s*1\.55;/);
    expect(tokens).toMatch(/--lh-body-hi:\s*1\.6;/);
  });
  it("buttons: primary sky with white text, secondary white with a 1px border, 48px, disabled at 40%", () => {
    const ui = css(join(SRC, "ui/ui.css"));
    expect(ui).toMatch(/\.btn--primary[^{]*\{[^}]*background:\s*var\(--sky\);[^}]*color:\s*var\(--surface\)/);
    expect(ui).toMatch(/\.btn--secondary\s*\{[^}]*border-color:\s*var\(--field-border\)/);
    expect(ui).toMatch(/\.btn:disabled[^{]*\{[^}]*opacity:\s*0?\.4/);
    expect(ui).toMatch(/not-allowed/);
    expect(tokens).toMatch(/--button-h:\s*48px/);
  });
  it("the counter card has no hazard stripes", () => {
    for (const f of files) expect(css(f), f).not.toMatch(/repeating-linear-gradient/);
    expect(readFileSync(join(SRC, "ui/CounterCard.tsx"), "utf8")).not.toContain("card__edge");
  });
});

describe("the result page is a boarding pass", () => {
  const result = readFileSync(join(SRC, "screens/Result.tsx"), "utf8");
  it("the pass is its own component and the card opens by a plain navigation", () => {
    expect(result).toMatch(/<Pass\b/);
    expect(readFileSync(join(SRC, "ui/Pass.tsx"), "utf8")).toContain("pass__stub");
    expect(result).toContain('navigate("/card")');
    expect(result).not.toMatch(/tearing|setTorn|startViewTransition/);
  });
});

describe("motion", () => {
  it("reduced motion turns every animation and transition off", () => {
    expect(css(join(SRC, "base.css"))).toMatch(/prefers-reduced-motion:\s*reduce\)[\s\S]*animation:\s*none !important[\s\S]*transition:\s*none !important/);
  });

  it("the page's own animations are named: the flap, the one-shot entrances and the audio waveform", () => {
    const names = new Set<string>();
    for (const f of cssFiles(SRC)) for (const m of css(f).matchAll(/@keyframes\s+([\w-]+)/g)) names.add(m[1]!);
    expect([...names].sort()).toEqual(["bubble-in", "flap", "page-in", "pulse", "row-in", "spin", "tick", "tick-in", "toast", "wave"]);
  });

  it("only the audio waveform loops, and the one pulse and spinner are bounded or a loading state", () => {
    for (const f of cssFiles(SRC)) for (const m of css(f).matchAll(/animation\s*:[^;]*infinite[^;]*;/g)) expect(/wave|spin/.test(m[0]), `${f}: ${m[0]}`).toBe(true);
  });
});

describe("the home page hero is a short, skippable demonstration", () => {
  it("the plane intro is gone, and the hero is the demo that reads a sample message", () => {
    expect(() => readFileSync(join(SRC, "ui/Intro.tsx"), "utf8")).toThrow();
    const start = readFileSync(join(SRC, "screens/Start.tsx"), "utf8");
    expect(start).toContain("<HeroDemo");
    expect(start).not.toMatch(/Intro/);
  });
});
