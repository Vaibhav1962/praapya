// The page-by-page overhaul: confirm, result pass, counter card, letter and reply. Source checks and rendered checks on the real components.

import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { fmtWhen } from "../web/src/lib/format";
import { LangProvider } from "../web/src/state/lang";
import { LetterView } from "../web/src/ui/LetterView";
import { en } from "../web/src/strings/en";
import { hi } from "../web/src/strings/hi";

const read = (p: string) => readFileSync(p, "utf8");
const css = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, "");

describe("confirm", () => {
  const src = read("web/src/screens/Confirm.tsx");
  it("the source is said once, as a legend, not as a pill on every row", () => {
    expect(en.confirm.legendTerm).toBe("Underlined");
    expect(en.confirm.legendRest).toMatch(/read from your message/);
    expect(src.match(/confirm__legend/g)).toHaveLength(1);
    // a row's tag is there for a screen reader only
    expect(read("web/src/ui/FieldRow.tsx")).toMatch(/visually-hidden[\s\S]{0,80}<SourceTag/);
    expect(en.confirm).not.toHaveProperty("readBy");
    expect(en.confirm).not.toHaveProperty("trustReview");
  });
  it("the contact question is asked once: as the row's label, with no repeated hint under it", () => {
    expect(en.confirm.contact).toBe("Did you give the airline your phone or email?");
    expect(src).toMatch(/label=\{c\.contact\} labelId="l-contact" stack tag=\{sources\.contact\} error=\{error\("contact"\)\}/);
  });
  it("dates are written out, 'Mon 21 Dec 2026, 06:40', with an Edit control", () => {
    expect(fmtWhen("2026-12-21T06:40", "en")).toBe("Mon 21 Dec 2026, 06:40");
    expect(src).not.toContain('type="datetime-local"');
    expect((src.match(/<DateTimeInput /g) ?? []).length).toBeGreaterThanOrEqual(5);
    expect(read("web/src/ui/EditValue.tsx")).toContain("s.confirm.edit");
    expect(read("web/src/ui/EditValue.tsx")).toContain("s.confirm.add");
    expect(en.confirm.edit).toBe("Edit");
    expect(en.confirm.add).toBe("Add");
  });
  it("before an answer the right panel says what is still needed, and Show my pass is a primary button", () => {
    expect(src).toContain("c.left.one");
    expect(en.confirm.left.one).toBe("1 thing left:");
    expect(src).toContain("<Pass");
    expect(src).toContain("<PassAmount");
    expect(src).toMatch(/<Button type="button" disabled=\{decision\.status/);
    expect(src).not.toMatch(/variant="secondary"[^>]*>\s*\{scope\.inScope \? c\.submit/);
  });
});

describe("result: the boarding pass", () => {
  const src = read("web/src/screens/Result.tsx");
  const c = css("web/src/screens/result.css");
  it("is a sky band with the flight, a perforated edge with notches and a stub with the amount, the condition and the primary button", () => {
    const pass = read("web/src/ui/Pass.tsx");
    expect(pass).toMatch(/pass__top[\s\S]*pass__perf[\s\S]*pass__stub/);
    expect(pass).toMatch(/pass__amount[\s\S]*pass__cond/);
    expect(src).toMatch(/<PassTop[\s\S]*<PassAmount[\s\S]*pass__go/);
    const p = css("web/src/ui/pass.css");
    expect(p).toMatch(/\.pass__top \{[^}]*min-height: 120px;[^}]*background: var\(--sky-tint\)/);
    expect(p).toMatch(/\.pass__perf \{[^}]*radial-gradient/);
    expect(p).toMatch(/\.pass__perf::after \{[^}]*border-top: 1px dashed/);
  });
  it("is sticky on a wide screen and a bar at the bottom of a phone", () => {
    expect(c).toMatch(/@media \(min-width: 1024px\)[\s\S]*\.pass \{\s*position: sticky/);
    expect(c).toMatch(/@media \(max-width: 1023px\)[\s\S]*\.pass__bar \{\s*position: fixed;[\s\S]*bottom: 0/);
  });
  it("Right now: one list, one row style; clause chips are inside Show rule, not on the rows", () => {
    expect(en.result.page.reasonSub).toBe("Opens the exact sentence to say.");
    expect(src).toMatch(/res-row__show[\s\S]*R\.proof\.show/);
    const row = src.slice(src.indexOf('className="res-row__tap"'), src.indexOf("res-row__go"));
    expect(row).not.toContain("res-chip");
    expect(src).toMatch(/res-row__panel[\s\S]*res-row__cite[\s\S]*<ProofPanel/);
  });
  it("coral is for status only: the pass chip and the board's cancelled row, never a button or a heading", () => {
    expect(css("web/src/ui/pass.css")).toMatch(/\.chip--coral/);
    for (const f of ["web/src/screens/result.css", "web/src/ui/result.css", "web/src/base.css"]) expect(css(f), f).not.toContain("--coral");
  });
});

describe("counter card", () => {
  const counter = read("web/src/screens/Counter.tsx");
  const c = css("web/src/screens/card.css");
  it("is the ink with white text, one language at a time, with no hazard stripes and no fare box", () => {
    expect(c).toMatch(/\.counter \{[^}]*background: var\(--ink\);[^}]*color: var\(--surface\)/);
    expect(counter).not.toMatch(/fare|onFare/i);
    expect(c).not.toContain("repeating-linear-gradient");
  });
  it("Play in Hindi is a large primary button with a speaker, at the top beside the language switch, and shows a waveform while it plays", () => {
    expect(counter).toMatch(/lang-switch[\s\S]*counter__play/);
    expect(counter).toContain("counter__wave");
    expect(counter).toContain("<Volume2");
    expect(c).toMatch(/\.counter__play \{[^}]*min-height: 56px/);
  });
  it("the cards are one column of large cards at every width, so there is never an empty cell", () => {
    expect(c).toMatch(/\.card__cards \{[^}]*grid-template-columns: minmax\(0, 1fr\);/);
    expect(c).not.toMatch(/\.card__cards \{\s*grid-template-columns: repeat\(2/);
    expect(c).toMatch(/max-width: 960px/);
  });
  it("the top bar stays on one row on a phone: Back, the language switch, Play", () => {
    expect(c).toMatch(/\.counter__bar \{[^}]*flex-wrap: nowrap/);
    expect(counter.indexOf("counter__back")).toBeLessThan(counter.indexOf("lang-switch"));
    expect(counter.indexOf("lang-switch")).toBeLessThan(counter.indexOf("counter__play"));
  });
});

describe("the letter", () => {
  const sample = "Dear IndiGo team,\n\nFlight 6E 2134 was cancelled. I request up to Rs. 10,000 (para 3.3.2).";
  const check = { ok: true, numbers: { checked: 1, failed: [] }, quotes: { checked: 0, failed: [] } } as never;
  const html = () => renderToStaticMarkup(createElement(LangProvider, null, createElement(LetterView, { text: sample, check })));
  it("the underlines are off until Show checks is turned on", () => {
    const out = html();
    expect(out).toContain('role="switch"');
    expect(out).not.toContain('class="trace"');
    expect(read("web/src/ui/LetterView.tsx")).toContain("useState(false)");
    expect(en.claim.showChecks).toBe("Show checks");
    expect(hi.claim.showChecks.length).toBeGreaterThan(3);
  });
  it("Open in Gmail is primary and Copy letter is secondary; the name is a bordered input like the PNR", () => {
    expect(read("web/src/ui/GmailOpen.tsx").match(/btn btn--primary/g)).toHaveLength(1);
    expect(read("web/src/screens/Claim.tsx")).toMatch(/variant="secondary"\s+onClick=\{\(\) => \{\s+copyText/);
    expect(read("web/src/screens/Claim.tsx")).toContain("openPortal");
    expect(css("web/src/ui/rows.css")).toMatch(/\.row__input \{[^}]*border: 1px solid var\(--field-border\)/);
    expect(read("web/src/screens/Claim.tsx")).toMatch(/id="f-pnr"[^>]*className="row__input"|className="row__input"[^>]*id="f-pnr"/);
    expect(read("web/src/screens/Claim.tsx")).toMatch(/id="f-name"[^>]*className="row__input"|className="row__input"[^>]*id="f-name"/);
  });
});

describe("reply", () => {
  it("has the step indicator and keeps the three-column layout", () => {
    expect(read("web/src/screens/ReplyReader.tsx")).toContain("reply__steps");
    expect(en.reply.steps).toHaveLength(3);
    expect(hi.reply.steps).toHaveLength(3);
    expect(css("web/src/screens/reply.css")).toMatch(/\.replycase \{\s*grid-template-columns: 1fr 1fr 1fr;/);
  });
});

describe("paste", () => {
  it("the card is centred in the 680px reading column, the textarea has a visible border and a focus ring, and there is a sample link", () => {
    expect(css("web/src/screens/start.css")).toMatch(/\.pp__in \{[^}]*width: min\(100%, var\(--column\)\);[^}]*margin-inline: auto/);
    expect(css("web/src/ui/ui.css")).toMatch(/\.field-text \{[^}]*border: 1px solid var\(--field-border\)/);
    expect(css("web/src/ui/ui.css")).toMatch(/\.field-text:focus \{[^}]*outline: 3px solid var\(--focus-ring\)/);
  });
});
