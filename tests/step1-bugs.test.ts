// The eleven wording and behaviour fixes: strings gone, boards that say what the rules do not give, boards that break only between phrases.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { defaultRules } from "../rules";
import { boardLines } from "../web/src/lib/boardLines";
import { describeOutcome } from "../web/src/lib/describe";
import { phrases, widest } from "../web/src/lib/flap";
import { en } from "../web/src/strings/en";
import { hi } from "../web/src/strings/hi";
import { cancellation, run } from "./helpers";

const all = (o: unknown): string => JSON.stringify(o);

describe("strings that must be gone from the UI", () => {
  for (const [name, t] of [["en", en], ["hi", hi]] as const) {
    it(`${name}: no builder sentence, no set-up lists, no eight addresses, no verify-clauses command, no decide function`, () => {
      const text = all(t);
      expect(text).not.toMatch(/builder has not opened|बनाने वाले ने/);
      expect(text).not.toMatch(/Set up on this copy|Not set up on this copy/);
      expect(text).not.toMatch(/eight public|आठ सार्वजनिक/);
      expect(text).not.toMatch(/npm run verify-clauses/);
      expect(all(t.how)).not.toMatch(/decide function|function that works out|Lambda that works out/i);
    });
  }
  it("the details fold says the others are Praapya's reading only when some clause is not verified", () => {
    expect(en.limits.verified).not.toMatch(/The others/);
    expect(en.limits.verifiedSome).toMatch(/The others/);
    expect(hi.limits.verified).not.toMatch(/बाकी/);
  });
  it("the reply page quotes the airline's words", () => {
    expect(en.reply.foundNote).toContain("Each one quotes the airline’s words");
    expect(en.reply.foundNote).not.toContain("your own words");
  });
  it("the footer motto", () => {
    expect(hi.foot.tagline).toBe("प्राप्य: नियम क्या कहते हैं, जानिए");
    expect(en.foot.tagline).toBe(hi.foot.tagline);
  });
});

describe("a day board for 'no compensation' says what the rules do not give", () => {
  const toldEarly = cancellation({ noticeMin: 26 * 60, blockMin: 170, reason: "operational reasons" });
  const view = describeOutcome(run(toldEarly), "en", en, defaultRules);
  it("the board is negative and names what is left; the caption says why", () => {
    expect(view.tone).toBe("none");
    expect(boardLines(view)).toEqual(["No cash · refund or new flight"]);
    expect(view.passNote).toMatch(/told .*or more before departure/);
  });
  it("a board with an amount never carries the no-cash line", () => {
    const paying = describeOutcome(run(cancellation({ noticeMin: 200, blockMin: 170, reason: "operational reasons" })), "en", en, defaultRules);
    expect(JSON.stringify(boardLines(paying))).not.toMatch(/No cash/i);
  });
  it("Hindi has the same board line", () => {
    const v = describeOutcome(run(toldEarly), "hi", hi, defaultRules);
    expect(boardLines(v)).toEqual([hi.result.pass.noCashRefund]);
  });
});

describe("boards break between phrases, never inside a word", () => {
  it("phrases are the parts between ' · '", () => {
    expect(phrases("REFUND + UP TO ₹10,000 · IF THE REASON IS THE AIRLINE'S")).toEqual(["REFUND + UP TO ₹10,000", "IF THE REASON IS THE AIRLINE'S"]);
  });
  it("the board's width is the longest phrase, not the whole line", () => {
    expect(widest(["AAAA · BB"])).toBeCloseTo(widest(["AAAA"]), 5);
  });
  it("the CSS keeps a word whole and has one board look", () => {
    const css = readFileSync("web/src/ui/board.css", "utf8");
    expect(css).toMatch(/\.board__word\s*\{[^}]*flex-wrap:\s*nowrap/);
    expect(css).not.toMatch(/board--light/);
    expect(readFileSync("web/src/ui/Board.tsx", "utf8")).not.toMatch(/board--\$\{variant\}/);
  });
});

describe("Replay on a day page", () => {
  const src = readFileSync("web/src/screens/Days.tsx", "utf8");
  it("scrolls to the first passenger and reveals the passes one after another, 150 ms apart", () => {
    expect(src).toMatch(/scrollIntoView/);
    expect(src).toMatch(/--reveal[^;]*\$\{pi \* 150\}ms/);
  });
});
