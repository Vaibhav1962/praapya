// The home page: a live board that reads a sample message, one sourced line of proof, the three steps, the one question, and what it is built on.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { defaultRules } from "../rules";
import { boardLines } from "../web/src/lib/boardLines";
import { describeOutcome } from "../web/src/lib/describe";
import { heroMessage, heroRun, HERO_KEYS } from "../web/src/lib/heroSample";
import { PROOF_SOURCE_URL } from "../web/src/lib/links";
import { en } from "../web/src/strings/en";
import { hi } from "../web/src/strings/hi";

const read = (p: string) => readFileSync(p, "utf8");

describe("the hero sample message", () => {
  const today = { y: 2026, m: 12, d: 20 };
  it("is the 6E 2417 DEL-BOM 06:40 cancellation, dated tomorrow, and every key word is in it", () => {
    const m = heroMessage(today);
    expect(m).toContain("21 Dec");
    for (const k of HERO_KEYS) expect(m, k).toContain(k);
  });
  it("goes through the real parser and engine to refund plus up to Rs 10,000 if the reason is the airline's", () => {
    const r = heroRun(today);
    expect(r.parsed.looksLikeFlightMessage).toBe(true);
    expect(r.decision.status).toBe("ok");
    if (r.decision.status !== "ok") return;
    const v = describeOutcome(r.decision, "en", en, defaultRules);
    expect(v.passNote).toBeTruthy();
    expect(v.passAmount).toBe("Up to ₹10,000");
    expect(v.passConditionShort).toEqual(["If the reason is the airline’s"]);
    expect(boardLines(v).length).toBeGreaterThan(0);
  });
});

describe("the hero component", () => {
  const src = read("web/src/ui/HeroDemo.tsx");
  it("labels the message as invented, reads it with six coloured underlines 120 ms apart, draws the path, then raises the pass", () => {
    expect(en.start.demo.label).toBe("Sample message, invented for testing");
    expect(src).toContain("s.start.demo.label");
    expect(src).toContain("hero-demo__key");
    expect(src).toMatch(/120/);
    expect(src).toMatch(/KEY_TONES/);
    const css = read("web/src/screens/start.css");
    expect(css).toMatch(/hero-demo__key--sky\.is-read/);
    expect(css).toMatch(/hero-demo__key--coral\.is-read/);
    expect(css).toMatch(/hero-demo__key--lilac\.is-read/);
  });
  it("is skippable, and with reduced motion it starts at the end state", () => {
    expect(src).toMatch(/useState\(reduced \? keyCount : 0\)/);
    expect(src).toMatch(/useState\(reduced\)/);
    expect(src).toContain("prefersReducedMotion()");
    expect(src).toMatch(/keydown/);
    expect(src).toMatch(/skip/i);
  });
  it("has the big red button, Paste the airline’s message, and the smaller Try it with a sample message (which prefills the paste page)", () => {
    expect(en.start.demo.tryIt).toBe("Try it with a sample message");
    expect(en.start.demo.pasteYours).toBe("Paste the airline’s message");
    const start = read("web/src/screens/Start.tsx");
    expect(start).toMatch(/btn--primary btn--lg[^>]*>\s*\{s\.start\.demo\.pasteYours\}/);
    expect(start.indexOf("btn--primary btn--lg")).toBeLessThan(start.indexOf("btn--secondary btn--small"));
    expect(start).toMatch(/btn--secondary btn--small[^\n]*onClick[^\n]*\n\s*\{s\.start\.demo\.tryIt\}/);
    expect(read("web/src/screens/Start.tsx")).toContain('navigate("/paste", { state: { prefill: true } })');
  });
});

describe("the rest of the page", () => {
  const start = read("web/src/screens/Start.tsx");
  it("is the hero and, when it has a source, one proof line; the sections that only repeated the other pages are gone", () => {
    expect(start.indexOf("<HeroDemo")).toBeLessThan(start.indexOf("PROOF_SOURCE_URL &&"));
    for (const gone of ["<AwsDiagram", "home-ask", "steps__row", "decide__branches"]) expect(start, gone).not.toContain(gone);
  });
  it("shows the proof line only with its source: no address is invented, and none is in the repository yet", () => {
    expect(en.start.proof).toBe("In December 2025, flight cancellations hit over 10.4 lakh passengers in India.");
    expect(en.start.proofSource).toBe("DGCA data, reported by PTI");
    expect(read("web/src/lib/links.ts")).toContain("TODO");
    expect(PROOF_SOURCE_URL === "" || /^https:\/\//.test(PROOF_SOURCE_URL)).toBe(true);
  });
  it("the AWS diagram lives on the How it works page, with Amplify, Lambda, Polly, DynamoDB, Step Functions, EventBridge Scheduler and CloudWatch", () => {
    const d = read("web/src/ui/AwsDiagram.tsx");
    for (const n of ["AWS Amplify", "AWS Lambda", "Amazon Polly", "Amazon DynamoDB", "AWS Step Functions", "Amazon EventBridge Scheduler", "Amazon CloudWatch"]) expect(d, n).toContain(n);
    expect(d).toContain("No AI model");
    expect(read("web/src/screens/HowItDecides.tsx")).toContain("<AwsDiagram describe");
    expect(Object.keys(hi.how.aws.diagram).sort()).toEqual(Object.keys(en.how.aws.diagram).sort());
  });
  it("the paste page has the sample link under the box", () => {
    expect(en.start.useSample).toBe("Use a sample message");
  });
});
