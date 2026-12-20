// The counter card shows ONE language at a time. In English there is no Devanagari anywhere on the card; in Hindi there is
// no English sentence (only proper nouns, flight numbers, route names and clause numbers). The clause wording is the
// official English text: it sits behind the "Show the clause" fold and is not in the page until the fold is opened.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { defaultRules, type Facts } from "../rules";
import { buildCard } from "../web/src/lib/card";
import { en } from "../web/src/strings/en";
import { hi } from "../web/src/strings/hi";
import { CounterCard } from "../web/src/ui/CounterCard";
import { cancellation, delay, deniedBoarding, run } from "./helpers";

const FLIGHT = "6E 2134";
const WHERE = { from: "Delhi", to: "Bengaluru", date: { en: "Fri 18 Dec", hi: "शुक्र 18 दिस॰" } };
const scenarios: Facts[] = [
  cancellation({ noticeMin: 200, blockMin: 170, reason: "operational reasons" }),
  cancellation({ noticeMin: 200, blockMin: 95, reason: "crew unavailability", fare: 6850 }),
  cancellation({ noticeMin: 120, blockMin: 170, reason: "due to dense fog at Delhi" }),
  cancellation({ noticeMin: 4320, blockMin: 170, reason: "operational reasons" }),
  delay({ delayMin: 135, blockMin: 180, checkedIn: true }),
  delay({ delayMin: 420, blockMin: 170, domestic: true, checkedIn: true }),
  deniedBoarding({ altMin: 540, overbooked: true }),
];

function html(f: Facts, lang: "en" | "hi", withWhere = true): string {
  const card = buildCard(run(f), FLIGHT, defaultRules, withWhere ? WHERE : undefined);
  return renderToStaticMarkup(
    createElement(CounterCard, { card, lang, s: lang === "hi" ? hi : en, tone: card.amount ? "owed" : "none", large: false }),
  );
}

const text = (h: string) =>
  h
    .replace(/<[^>]*>/g, " ")
    .replace(/&quot;|&#x27;|&amp;/g, " ")
    .replace(/\s+/g, " ");

// Words that stay in Latin script in Hindi: the flight, the route's place names, the paragraph reference, DGCA, the airline.
const ALLOWED = /\b(6E|2134|Delhi|Bengaluru|CAR|DGCA|IndiGo|Fri|Dec)\b|\d[\d.,]*/g;

describe("the counter card is in one language at a time", () => {
  it("English: no Devanagari anywhere", () => {
    for (const f of scenarios) expect(text(html(f, "en")), JSON.stringify(f)).not.toMatch(/[ऀ-ॿ]/);
  });

  it("Hindi: no English words besides proper nouns, flight numbers and clause numbers", () => {
    for (const f of scenarios) {
      // The clause quote and its citation are the official English wording, marked lang="en"; they are the one English text on a Hindi card.
      const hiHtml = html(f, "hi").replace(/<blockquote[\s\S]*?<\/blockquote>/g, " ").replace(/<span lang="en">[\s\S]*?<\/span>/g, " ").replace(/<a [\s\S]*?<\/a>/g, " ");
      const left = text(hiHtml).replace(ALLOWED, " ").replace(/[₹()·:.,।\-–]/g, " ");
      const words = left.match(/[A-Za-z]{2,}/g) ?? [];
      expect(words, JSON.stringify(f)).toEqual([]);
    }
  });

  it("the clause wording is in the page in full under each ask, in English, with the PDF link, in either language", () => {
    for (const lang of ["en", "hi"] as const) {
      const h = html(scenarios[0]!, lang);
      expect(h).toContain("<blockquote lang=\"en\">");
      expect(h).toContain("ask__cite");
      expect(h).not.toContain("<details");
    }
    const quote = buildCard(run(scenarios[0]!), FLIGHT, defaultRules, WHERE).asks.find((x) => x.quote)!.quote!.text;
    const escaped = quote.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
    expect(html(scenarios[0]!, "en")).toContain(escaped);
  });

  it("the amount is on the card once, in the chosen language only", () => {
    const en1 = html(scenarios[0]!, "en");
    expect(en1.match(/₹10,000/g)).toHaveLength(1);
    expect(en1).toContain("Up to ₹10,000");
    const hi1 = html(scenarios[0]!, "hi");
    expect(hi1.match(/₹10,000/g)).toHaveLength(1);
    expect(hi1).toContain("₹10,000 तक");
    expect(hi1).not.toContain("Up to");
  });

  it("the headline carries the route and the date, in the chosen language", () => {
    expect(text(html(scenarios[0]!, "en"))).toContain("My flight 6E 2134 (Delhi to Bengaluru, Fri 18 Dec) was cancelled");
    expect(text(html(scenarios[0]!, "hi"))).toContain("मेरी उड़ान 6E 2134 (Delhi से Bengaluru, शुक्र 18 दिस॰)");
    expect(text(html(scenarios[0]!, "en"))).not.toContain("(Delhi to Bengaluru)(");
  });

  it("no 'Rule' pill and no 'From your message' tag, and no label element on a card", () => {
    for (const lang of ["en", "hi"] as const) {
      for (const f of scenarios) {
        const h = html(f, lang);
        expect(h).not.toContain('class="kind');
        expect(h).not.toContain("data-kind");
        expect(text(h)).not.toMatch(/\bRule\b|From your message|आपके संदेश से/);
      }
    }
  });

  it("a card shows the ask, one line of why with the clause ref, and one 'when' line holding all its conditions", () => {
    const h = html(scenarios[0]!, "en");
    expect(h.match(/class="ask__why"/g)?.length).toBe(h.match(/<li class="ask /g)?.length);
    expect(h.match(/class="ask__when"/g)?.length).toBeLessThanOrEqual(h.match(/<li class="ask /g)!.length);
    expect(h).toContain('class="ask__ref"');
    expect(h).toContain("CAR 3.3.2");
    expect(h).toContain("chip chip--lilac");
  });

  it("the cards are in order (refund, either/or, meals) and meals are one card", () => {
    const h = text(html(scenarios[0]!, "en"));
    const a = h.indexOf("full refund");
    const b = h.indexOf("either another flight");
    const c = h.indexOf("meals and refreshments");
    expect(a).toBeGreaterThan(-1);
    expect(b).toBeGreaterThan(a);
    expect(c).toBeGreaterThan(b);
    expect(h.match(/Please give me meals and refreshments/g)).toHaveLength(1);
  });

  it("there is no fare box on the counter card: the fare is typed on the result", () => {
    expect(html(scenarios[0]!, "en")).not.toContain('id="card-fare"');
    expect(html(scenarios[2]!, "en")).not.toContain('id="card-fare"');
  });

  it("no promise words on the card, in either language", () => {
    for (const lang of ["en", "hi"] as const) for (const f of scenarios) expect(text(html(f, lang))).not.toMatch(/you will (win|get)|guarantee|you should/i);
  });
});
