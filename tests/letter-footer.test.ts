// The "isn't legal advice" line is shown once, under a letter, outside the text that is copied or put in Gmail.

import { describe, expect, it } from "vitest";
import { defaultRules, type Facts } from "../rules";
import { buildEscalation, type EscalationInput } from "../web/src/lib/escalation";
import { planGmail } from "../web/src/lib/gmail";
import { buildLetter, chooseLetter, FOOTER, letterSubject, mailtoHref, type LetterInput } from "../web/src/lib/letter";
import { buildReasonRequest } from "../web/src/lib/reasonRequest";
import { buildFollowUp, CASE_ORDER } from "../web/src/lib/replyReader";
import { en } from "../web/src/strings/en";
import { hi } from "../web/src/strings/hi";
import { cancellation, run } from "./helpers";

const facts: Facts = cancellation({ noticeMin: 200, blockMin: 170, reason: "operational reasons" });
const input: LetterInput = { outcome: run(facts), facts, rules: defaultRules, airline: "IndiGo", from: "Delhi", to: "Bengaluru", name: "Priya S" };
const esc: EscalationInput = { ...input, step: "nodal_officer", prior: [{ key: "customer_care", at: "2026-12-18T03:12" }] };
const LINE = /isn['’]t legal advice|legal advice/i;

const letters: [string, string][] = [
  ["claim letter", buildLetter(input)],
  ["claim letter as chosen", chooseLetter(input).text],
  ["reason request", buildReasonRequest(input)],
  ["escalation letter", buildEscalation(esc)],
  ["reply follow-up", buildFollowUp(CASE_ORDER, { input, next: "nodal_officer", docs: [] }).text],
];

describe("the legal-advice line is not inside any letter", () => {
  for (const [name, text] of letters) {
    it(`${name}: the body does not contain it, and neither do the copied text, the mailto link or the Gmail link`, () => {
      expect(text).not.toMatch(LINE);
      expect(text).not.toContain(FOOTER);
      const mail = decodeURIComponent(mailtoHref("someone@example.test", letterSubject(input), text));
      expect(mail).not.toMatch(LINE);
      const gmail = planGmail({ airline: "IndiGo", stage: "customer_care", subject: "Subject", body: text, sample: false, devTo: "dev@example.test" });
      expect(decodeURIComponent(gmail.href)).not.toMatch(LINE);
    });
  }
  it("the line itself is the one in the strings, shown under the letter", () => {
    expect(en.disclaimer.replace(/’/g, "'")).toBe(FOOTER);
    expect(hi.disclaimer.length).toBeGreaterThan(10);
  });
});
