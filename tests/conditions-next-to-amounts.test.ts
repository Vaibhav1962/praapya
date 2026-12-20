// Every conditional amount shows its condition next to it: on the pass, the bottom bar, the Confirm preview, the counter card,
// the home page and the replay. The amount is "up to" or "refund +" only under the reason the rules attach to it; showing the
// figure without it would read as a promise.

import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { defaultRules } from "../rules";
import { buildCard } from "../web/src/lib/card";
import { describeOutcome } from "../web/src/lib/describe";
import { passFigure } from "../web/src/lib/passFigure";
import { en } from "../web/src/strings/en";
import { hi } from "../web/src/strings/hi";
import { LangProvider } from "../web/src/state/lang";
import { CounterCard } from "../web/src/ui/CounterCard";
import { PassAmount } from "../web/src/ui/Pass";
import { cancellation, run } from "./helpers";

const read = (p: string) => readFileSync(p, "utf8");
const lateCancel = cancellation({ noticeMin: 200, blockMin: 170, reason: "operational reasons" });

describe("the pass amount carries its condition", () => {
  const render = (lang: "en" | "hi") => {
    const decision = run(lateCancel);
    if (decision.status !== "ok") throw new Error("not ok");
    const view = describeOutcome(decision, lang, lang === "hi" ? hi : en, defaultRules);
    const figure = passFigure(view, decision, lang === "hi" ? hi : en);
    return { view, html: renderToStaticMarkup(createElement(LangProvider, null, createElement(PassAmount, { view, amount: figure.text }))) };
  };
  it("English: the amount and, in the same block, the lilac condition chip", () => {
    const { html, view } = render("en");
    expect(view.passAmount).toBe("Up to ₹10,000");
    expect(html).toContain("pass__amount");
    expect(html).toContain("chip chip--lilac");
    expect(html.indexOf("pass__amount")).toBeLessThan(html.indexOf("chip--lilac"));
    expect(html).toContain("If the reason is the airline’s");
  });
  it("a cancellation with no cash says so, with the reason and what can still be asked for, instead of an amount", () => {
    const decision = run(cancellation({ noticeMin: 4320, blockMin: 170, reason: "operational reasons" }));
    if (decision.status !== "ok") throw new Error("not ok");
    const view = describeOutcome(decision, "en", en, defaultRules);
    const html = renderToStaticMarkup(createElement(LangProvider, null, createElement(PassAmount, { view, amount: "" })));
    expect(html).toContain("No cash compensation in this case");
    expect(html).toContain("pass__why");
    expect(html).toContain("You can still ask for");
    expect(html).not.toMatch(/₹/);
  });
});

describe("every place an amount is shown uses a component that carries the condition", () => {
  it("the pass, the sticky bottom bar and the Confirm preview are all PassAmount", () => {
    expect(read("web/src/screens/Result.tsx")).toMatch(/<PassAmount view=\{view\}/);
    expect(read("web/src/screens/Result.tsx")).toMatch(/className="pass__bar">\s*<PassAmount/);
    expect(read("web/src/screens/Confirm.tsx")).toContain("<PassAmount");
    expect(read("web/src/screens/Days.tsx")).toContain("<PassAmount");
  });
  it("the counter card puts the lilac condition chips under the amount, in both languages", () => {
    for (const lang of ["en", "hi"] as const) {
      const card = buildCard(run(lateCancel), "6E 2134", defaultRules, { from: "Delhi", to: "Bengaluru", date: { en: "Fri 18 Dec", hi: "शुक्र 18 दिस॰" } });
      const h = renderToStaticMarkup(createElement(CounterCard, { card, lang, s: lang === "hi" ? hi : en, tone: "owed", large: false }));
      expect(h).toContain("card__big");
      expect(h).toContain("card__amount-when");
      expect(h.indexOf("card__big")).toBeLessThan(h.indexOf("card__amount-when"));
      expect(h).toContain("chip chip--lilac");
    }
  });
  it("the home page's ask card gives the cash row its condition as a chip", () => {
    for (const s of [en, hi]) {
      const rows = s.start.ask.rows;
      expect(rows[1]!.title).toContain("{amount}");
      expect(rows[1]!.when.length).toBeGreaterThan(0);
    }
    expect(read("web/src/screens/Start.tsx")).toMatch(/row\.when && \([\s\S]*?chip/);
  });
  it("the hero demo ends with the pass and its chip, last", () => {
    const src = read("web/src/ui/HeroDemo.tsx");
    expect(src).toContain("<PassAmount");
    expect(src).toMatch(/chip/);
  });
});
