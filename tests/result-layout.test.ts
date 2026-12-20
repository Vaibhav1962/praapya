// The result page (step 3), built around the passenger's questions, in this order: the departures board across the
// top; in the main column "Right now", "What you can ask for", one "Good to know" fold and one "Details" fold; and a
// sticky "Your claim" card on the right (a bar at the bottom of a phone). No rule, amount or logic is changed here:
// every row, clause and amount comes from the engine. What the rendered page shows (the flight and the amount once,
// four type sizes, one primary button in view, no "owed" or "certain") is checked in a real browser by `npm run audit`
// (rules result-once, result-type, result-primary, result-wording; the audit's self-test proves each rule fires).

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { en } from "../web/src/strings/en";
import { hi } from "../web/src/strings/hi";

const result = readFileSync("web/src/screens/Result.tsx", "utf8");
const css = readFileSync("web/src/screens/result.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const audit = readFileSync("scripts/design-audit.mjs", "utf8");
const at = (needle: string | RegExp) => {
  const i = typeof needle === "string" ? result.indexOf(needle) : result.search(needle);
  expect(i, String(needle)).toBeGreaterThan(-1);
  return i;
};

describe("result screen order", () => {
  it("is Right now, What you can ask for, Good to know, the letter preview, Details, then the boarding pass (first on a phone, in the second column on a wide screen)", () => {
    const order = [at('<section className="res-now"'), at('<h2 id="ask-title"'), at('<Fold id="good"'), at("<ClaimPreview />"), at('<Fold id="details"'), at("<Pass\n")];
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("Right now is the reason in writing, then the callout; the message to the airline is its own section after the asks", () => {
    const now = result.slice(at('<section className="res-now"'), at('<h2 id="ask-title"'));
    expect(now.match(/className="res-todo__row"/g)).toHaveLength(1);
    expect(now).toContain("P.reasonSub");
    expect(now).not.toContain("openCounter");
    const order = [now.indexOf('to="/reason"'), now.indexOf("res-callout")];
    expect(order.every((i) => i > -1)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(at('<section className="res-say"')).toBeGreaterThan(at('<h2 id="ask-title"'));
  });

  it("the callout is a title, the two sentences of the either/or text, and the source link", () => {
    const callout = result.slice(at('<aside className="res-card res-callout"'), at("</aside>"));
    expect(callout).toContain("R.either.title");
    expect(callout).toContain("R.either.body");
    expect(callout).toContain("DGCA_SOURCE_URL");
    expect(en.result.either.body.split(/(?<=\.)\s+/)).toHaveLength(2);
  });

  it("each ask is a row: a plain title, one muted line for when it applies, a clause chip and a chevron that opens the clause", () => {
    const row = result.slice(at("const askRow ="), at("// Nothing open:"));
    for (const needle of ["res-row__title", "res-row__when", "res-row__when", "chip--lilac", "res-row__chev", "aria-expanded={isOpen}", "<ProofPanel"]) expect(row, needle).toContain(needle);
  });

  it("there are exactly two folds, Good to know and Details, both closed, and the claim and reply links are there", () => {
    expect(result.match(/<Fold /g)).toHaveLength(2);
    expect(at('<Fold id="good"')).toBeLessThan(at('<Fold id="details"'));
    const fold = readFileSync("web/src/ui/Fold.tsx", "utf8");
    expect(fold).toMatch(/<details className="fold"/);
    expect(fold).not.toMatch(/<details[^>]*\bopen\b/);
    expect(result).toMatch(/navigate\("\/claim"\)/);
    expect(result).toMatch(/<Link to="\/reply" className="res-link">/);
  });

  it("the page has one primary action, the claim letter: under the message to the airline and in the pass, both the same button", () => {
    const buttons = [...result.matchAll(/<Button\b[^>]*>/g)].map((m) => m[0]);
    const primary = buttons.filter((b) => !/variant="(secondary|accent)"/.test(b));
    expect(primary).toHaveLength(2);
    for (const b of primary) expect(result.slice(result.indexOf(b), result.indexOf(b) + 900)).toContain("P.letter");
    expect(primary.every((b) => b.includes("onClick={writeLetter}") || result.slice(result.indexOf(b), result.indexOf(b) + 200).includes("writeLetter"))).toBe(true);
  });

  it("the page has a heading for screen readers that carries no flight number, route or amount, and the board has them once", () => {
    expect(result).toMatch(/<h1 className="res-title">\{fill\(P\.heading, \{ flight:/);
    expect(en.result.page.heading).toBe("What the rules say about flight {flight}");
    expect(result.match(/<PassTop\b/g)).toHaveLength(1);
    expect(result.match(/<PassAmount\b/g)).toHaveLength(1);
  });

  it("the 3.3.3 contact-details line is an assumption she can change, with a link to do it", () => {
    expect(en.result.page.contactAssumed).toMatch(/this assumes/i);
    expect(en.result.page.contactAssumed).toMatch(/you can change it/);
    expect(hi.result.page.contactAssumed).toMatch(/[ऀ-ॿ]/);
    expect(result).toMatch(/P\.contactAssumed[\s\S]{0,200}<Link to="\/check"/);
  });

  it("the pass is the flight on the tinted band, a perforated edge, then the stub: the amount, the button, the fare box, the reply link and the legal line", () => {
    const claim = result.slice(at("<Pass\n"));
    expect(claim).toContain("<PassTop");
    const order = [claim.indexOf("<PassAmount"), claim.indexOf("<Button"), claim.indexOf("pass__fare"), claim.indexOf('to="/reply"'), claim.indexOf("s.disclaimer")];
    expect(order.every((i) => i > -1)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    const pass = readFileSync("web/src/ui/Pass.tsx", "utf8");
    expect(pass.indexOf("pass__top")).toBeLessThan(pass.indexOf("pass__perf"));
    expect(pass.indexOf("pass__perf")).toBeLessThan(pass.indexOf("pass__stub"));
    expect(en.disclaimer).toMatch(/isn’t legal advice/);
  });

  it("the first-screen block is marked for the screenshot script", () => {
    expect(result).toContain("data-first-screen-end");
  });
});

describe("the page's words", () => {
  const ASK = ["heading", "nowTitle", "reasonLine", "askTitle", "always", "goodTitle", "goodAnswer", "claimTitle", "refundPlusUpTo", "refundPlusExact", "upTo", "exact", "noCash", "nothingYet", "letter", "letterSample", "replied", "rules", "contactAssumed", "contactChange"] as const;
  it("every string exists in both languages and Hindi is Hindi", () => {
    for (const k of ASK) {
      expect(en.result.page[k].length, k).toBeGreaterThan(0);
      expect(hi.result.page[k].length, k).toBeGreaterThan(0);
      if (k !== "exact") expect(hi.result.page[k], k).toMatch(/[ऀ-ॿ]|\{amount\}/);
    }
    expect(Object.keys(hi.result.page).sort()).toEqual(Object.keys(en.result.page).sort());
  });

  it("no 'owed', 'certain' or promise in the new page's words or in the lines it shows without a fold", () => {
    const bad = /\bowed\b|\bcertain\b|guarantee|you will (win|get|receive)|you are entitled/i;
    for (const v of [...Object.values(en.result.page), en.result.either.title, en.result.either.body, en.result.weather, en.result.outsideOther, en.result.notOwed, en.result.nothing.title, en.board.nothingOwed]) expect(v, v).not.toMatch(bad);
    expect(en.evidence.note).not.toMatch(bad);
  });

  it("the cash and refund are put as what the rules say, never as a promise", () => {
    expect(en.result.page.refundPlusUpTo).toBe("Refund + up to {amount}");
    expect(en.result.either.body).toMatch(/may not follow/);
    expect(en.result.either.body).toMatch(/subject to the reason/);
  });
});

describe("the page's style: the type scale, one card, one divider, visible focus, reduced motion", () => {
  it("uses only the scale: small, body, lead and h3 sizes", () => {
    const sizes = new Set([...css.matchAll(/font-size:\s*([^;]+);/g)].map((m) => m[1]!.trim()));
    for (const s of sizes) expect(["var(--t-small)", "var(--t-body)", "var(--t-lead)", "var(--t-h3)", "var(--t-h2)", "var(--t-h1)", "var(--t-meta)", "inherit"], s).toContain(s);
    const tokens = readFileSync("web/src/tokens.css", "utf8");
    expect(tokens).toMatch(/--t-body:\s*17px/);
    expect(tokens).toMatch(/--t-small:\s*15px/);
    expect(tokens).toMatch(/--t-meta:\s*13px/);
  });

  it("one card style: tokens for the corner, and no shadow", () => {
    const radii = new Set([...css.matchAll(/border-radius:\s*([^;]+);/g)].map((m) => m[1]!.trim()));
    expect([...radii].every((r) => r === "0" || r === "50%" || /^var\(--radius[a-z-]*\)$/.test(r))).toBe(true);
    expect([...css.matchAll(/(?<!-)box-shadow:\s*([^;]+);/g)].map((m) => m[1]!.trim())).toEqual([]);
  });

  it("one divider style: a one-pixel line", () => {
    const borders = [...css.matchAll(/border-(?:top|bottom)\s*:\s*([^;]+);/g)].map((m) => m[1]!.trim());
    for (const b of borders) expect(b).toMatch(/^1px solid var\(--line\)$|^none$|^0$/);
  });

  it("no box inside a box: the clause under a row has no box of its own, only a 3px quote border", () => {
    expect(css).toMatch(/\.res-row \.proof \{[^}]*background: none;[^}]*border-left: 3px solid[^}]*border-radius: 0;/);
  });

  it("the keyboard focus comes from the one global ring, and the row never removes it", () => {
    expect(readFileSync("web/src/base.css", "utf8")).toMatch(/:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--sky\)/);
    expect(css).not.toMatch(/outline:\s*(none|0)/);
  });

  it("motion: the chevron and the clause panel animate only through the tokens, and reduced motion turns them off globally", () => {
    for (const m of css.matchAll(/transition:\s*([^;]+);/g)) expect(m[1], m[0]).toMatch(/var\(--dur-/);
    expect(readFileSync("web/src/base.css", "utf8")).toMatch(/prefers-reduced-motion:\s*reduce/);
  });

  it("wide: a sticky card in a second column; phone: the amount and button are a bar fixed to the bottom of the screen", () => {
    expect(css).toMatch(/@media \(min-width: 1024px\) \{\s*\.res-cols \{\s*grid-template-columns: minmax\(0, 1fr\) 380px;[\s\S]*?\.pass \{\s*position: sticky;/);
    expect(css).toMatch(/@media \(max-width: 1023px\) \{[\s\S]*?\.pass__bar \{\s*position: fixed;[\s\S]*?bottom: 0;/);
  });
});

describe("the audit holds the page to these rules in a real browser", () => {
  it("has the four result rules, each with a self-test case, at 375, 768, 1440 and 2560", () => {
    for (const rule of ["result-once", "result-type", "result-primary", "result-wording"]) {
      expect(audit).toContain(`add("${rule}"`);
      expect(audit).toContain(`["${rule}", `);
    }
    expect(audit).toMatch(/widths: \[375, 768, 1440, 2560\]/);
  });
});
