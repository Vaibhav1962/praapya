// The counter card, the stepper and the intro: the changes of 19 Dec (conditions once, sticky voice button, full-height
// highlight, only the stages that exist, intro once per session).

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { en } from "../web/src/strings/en";
import { hi } from "../web/src/strings/hi";

const read = (p: string) => readFileSync(p, "utf8");

describe("what to say to the airline, on the result page", () => {
  const result = read("web/src/screens/Result.tsx");
  const css = read("web/src/screens/card.css");

  it("the counter card page is gone: no route, no screen, no dark background, no audio button", () => {
    expect(() => read("web/src/screens/Counter.tsx")).toThrow();
    expect(read("web/src/App.tsx")).not.toMatch(/Counter|\/card/);
    expect(css).not.toMatch(/\.counter|var\(--ink\);\s*\n?\s*color: var\(--surface\)/);
    expect(result).not.toContain('navigate("/card")');
  });

  it("the result shows the whole message with its clauses, and the claim letter button right under it", () => {
    const at = (s: string) => result.indexOf(s);
    expect(at("<CounterCard")).toBeGreaterThan(at('<h2 id="ask-title"'));
    expect(at("className=\"btn--auto btn--lg\" onClick={writeLetter}")).toBeGreaterThan(at("<CounterCard"));
    expect(at("className=\"btn--auto btn--lg\" onClick={writeLetter}")).toBeLessThan(at("pass__bar"));
  });

  it("the amount sits in a marigold fill block with ink text, and has more line height in Devanagari", () => {
    const big = css.slice(css.indexOf(".card__big {"), css.indexOf(".card--none .card__big"));
    expect(big).toMatch(/background: var\(--marigold-fill\);/);
    expect(big).toMatch(/color: var\(--ink\);/);
    expect(css).toMatch(/html\[lang="hi"\] \.card__big \{\s*line-height: 1\.5;/);
  });

  it("the card's labels exist in both languages", () => {
    for (const k of ["askTitle", "when", "clauseNote", "route", "where", "askRefund", "askEither", "askCash", "meals", "hotel", "whyMeals"] as const) {
      expect(en.card[k].length, k).toBeGreaterThan(0);
      expect(hi.card[k].length, k).toBeGreaterThan(0);
    }
    expect(hi.card.askEither).not.toContain("मुझे या तो मुझे");
  });
});

describe("the stepper", () => {
  const shell = read("web/src/ui/Shell.tsx");
  it("shows only the stages the claim has: 3 for a sample, 4 for a letter, 5 once it is being followed", () => {
    expect(shell).toContain("s.stepper.steps.slice(0, sample ? 3 : tracking ? 5 : 4)");
    expect(shell).toContain("stages.map(");
    expect(shell).toMatch(/step > 0 && step <= stages\.length/);
    expect(en.stepper.steps.length).toBe(5);
    expect(hi.stepper.steps.length).toBe(5);
  });
});

describe("the follow-up status line", () => {
  it("is not Deadline red: the date is a reminder Praapya set, and the page says the gaps are not legal deadlines", () => {
    const css = readFileSync("web/src/screens/claim.css", "utf8");
    const rule = css.match(/\.ladder__status \{[^}]*\}/)![0];
    expect(rule).not.toContain("--deadline");
    expect(rule).not.toContain("--coral");
    expect(en.follow.gapNote).toMatch(/not legal deadlines/);
  });
});
