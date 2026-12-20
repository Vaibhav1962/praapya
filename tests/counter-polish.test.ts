// The counter card, the stepper and the intro: the changes of 19 Dec (conditions once, sticky voice button, full-height
// highlight, only the stages that exist, intro once per session).

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { en } from "../web/src/strings/en";
import { hi } from "../web/src/strings/hi";

const read = (p: string) => readFileSync(p, "utf8");

describe("the counter screen", () => {
  const counter = read("web/src/screens/Counter.tsx");
  const css = read("web/src/screens/card.css");

  it("the Play in Hindi / Stop button is in the bar, beside the language toggle, and the bar sticks", () => {
    const bar = counter.slice(counter.indexOf('className="counter__bar"'), counter.indexOf("<article"));
    expect(bar).toContain("counter__play");
    expect(bar).toContain("s.card.playHindi");
    expect(bar).toContain("s.card.playing");
    expect(bar).toContain("s.card.preparingBtn");
    expect(bar).toContain("Volume2");
    expect(bar.indexOf("lang-switch")).toBeLessThan(bar.indexOf("counter__play"));
    expect(css).toMatch(/\.counter__bar \{[^}]*flex-wrap: nowrap;/); // one row at every width
    expect(css).toMatch(/\.counter__bar \{[^}]*position: sticky;[^}]*top: 0;/);
    // Not also below the card: one button, not two.
    expect(counter.slice(counter.indexOf("</article>")).match(/s\.card\.playHindi/g)).toBeNull();
  });

  it("it still never plays by itself", () => {
    expect(counter).not.toMatch(/speak\(speechLines\(card\)\)[\s\S]{0,40}useEffect/);
    expect(counter.match(/speech\.speak\(/g)?.length).toBe(1);
    expect(counter).toMatch(/onClick=\{async \(\) => \{\s*if \(playing \|\| preparing\)/);
  });

  it("the amount sits in a marigold fill block with ink text, and has more line height in Devanagari", () => {
    const big = css.slice(css.indexOf(".card__big {"), css.indexOf(".card--none .card__big"));
    expect(big).toMatch(/background: var\(--marigold-fill\);/);
    expect(big).toMatch(/color: var\(--ink\);/);
    expect(big).not.toMatch(/linear-gradient/);
    expect(big).toMatch(/\.card__big\[lang="hi"\],\s*html\[lang="hi"\] \.card__big \{\s*line-height: 1\.75;/);
    expect(big).toMatch(/box-decoration-break: clone/);
  });

  it("the card's labels exist in both languages", () => {
    for (const k of ["askTitle", "when", "showClause", "clauseNote", "route", "where", "askRefund", "askEither", "askCash", "meals", "hotel", "whyMeals"] as const) {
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
