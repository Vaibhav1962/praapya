// The letter step (the claim page) and the buttons around it: no download, no "Goes to" line on this screen, every button
// that is off says why beside it, and no airline name or sample flight number in generic UI copy.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "../web/src/strings/en";
import { hi } from "../web/src/strings/hi";
import { planGmail } from "../web/src/lib/gmail";

const read = (p: string) => readFileSync(p, "utf8");
const tsx = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? tsx(join(dir, e.name)) : e.name.endsWith(".tsx") ? [join(dir, e.name)] : []));
const claim = read("web/src/screens/Claim.tsx");

describe("the claim page", () => {
  it("has no Download letter button, and no download string", () => {
    expect(claim).not.toMatch(/download/i);
    expect((en.claim as Record<string, unknown>).download).toBeUndefined();
    expect((hi.claim as Record<string, unknown>).download).toBeUndefined();
    for (const f of ["ReasonRequest", "ReplyReader"]) expect(read(`web/src/screens/${f}.tsx`), f).not.toMatch(/downloadText|\.download\}/);
  });

  it("does not show the 'Goes to' line or its source link on this screen, and the draft still uses the address", () => {
    expect(claim).toMatch(/<GmailOpen[^>]*showAddress=\{false\}/);
    const gmail = read("web/src/ui/GmailOpen.tsx");
    expect(gmail).toMatch(/!showAddress \? null/);
    // The address is still worked out for the Gmail draft.
    const plan = planGmail({ airline: "IndiGo", stage: "customer_care", subject: "s", body: "b", sample: false });
    expect(plan.href).toContain("mail.google.com");
    expect(plan.recipient?.address).toMatch(/@/);
    expect(plan.href).toContain(encodeURIComponent(plan.recipient!.address));
  });

  it("says beside Open in Gmail and beside the sent button that they are off until a name is added", () => {
    expect(claim).toMatch(/why=\{whyGmail \?\? undefined\}/);
    expect(claim).toMatch(/id="why-sent"/);
    expect(en.claim.why.gmail).toMatch(/until you add your name/);
    expect(en.claim.why.sent).toMatch(/until you add your name/);
    expect(hi.claim.why.gmail).toMatch(/[ऀ-ॿ]/);
    // and the buttons point at their reason for screen readers
    expect(claim).toMatch(/aria-describedby=\{whySent \? "why-sent"/);
  });

  it("the development switch is the only way to address a draft to a different inbox: the audit and tests never open a real airline's address", () => {
    const plan = planGmail({ airline: "IndiGo", stage: "customer_care", subject: "s", body: "b", sample: true });
    expect(plan.recipient ?? null).toBeNull(); // a sample draft has no To
  });
});

describe("every button that can be off says why", () => {
  // A Button, a button or a GmailOpen with `disabled=` must also carry the reason: aria-describedby (the note is beside it) or why=.
  const files = [...tsx("web/src/screens"), ...tsx("web/src/ui")].filter((f) => !f.endsWith("Button.tsx"));
  it("each disabled control names its reason", () => {
    const missing: string[] = [];
    for (const f of files) {
      const src = read(f);
      for (const m of src.matchAll(/<(Button|GmailOpen|button)\b[^>]*?\bdisabled\b(?:=\{[^}]*\})?[\s\S]*?>/g)) {
        const tag = m[0];
        if (f.endsWith("GmailOpen.tsx") && /^<Button/.test(tag)) {
          if (!/aria-describedby/.test(tag)) missing.push(`${f}: ${tag.slice(0, 80)}`);
          continue;
        }
        if (!/aria-describedby|why=/.test(tag)) missing.push(`${f}: ${tag.replace(/\s+/g, " ").slice(0, 90)}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("every reason string exists in both languages", () => {
    for (const k of Object.keys(en.claim.why) as (keyof typeof en.claim.why)[]) {
      expect(en.claim.why[k].length, k).toBeGreaterThan(0);
      expect(hi.claim.why[k], k).toMatch(/[ऀ-ॿ]/);
    }
    expect(en.start.whyGo.length).toBeGreaterThan(0);
    expect(en.reply.whyRead.length).toBeGreaterThan(0);
    expect(en.ocr.whyUse.length).toBeGreaterThan(0);
  });
});

describe("no airline name or sample flight number in generic UI copy", () => {
  // Words that name an airline or a flight. The only strings allowed to name one are about that airline's own published list
  // (evidence.cancelled: IndiGo's list), which is a source, not generic copy; the landing animation's caption is the scene
  // in design/praapya-landing-intro.html (held identical by a test).
  const NAMES = /\bIndiGo\b|\bAir India\b|\bAkasa\b|\bSpiceJet\b|\bVistara\b|\bAlliance Air\b|\bAir ?Asia\b|\b(6E|AI|QP|SG|UK)\s?\d{2,4}\b/;
  const ALLOWED = [/^evidence\.cancelled\./, /^start\.intro\./, /^intro\./];
  const walk = (o: unknown, path: string, out: Array<[string, string]>) => {
    if (typeof o === "string") out.push([path, o]);
    else if (Array.isArray(o)) o.forEach((v, i) => walk(v, `${path}.${i}`, out));
    else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) walk(v, path ? `${path}.${k}` : k, out);
  };
  for (const [lang, t] of [["en", en], ["hi", hi]] as const) {
    it(`the ${lang} strings name no airline and no sample flight`, () => {
      const all: Array<[string, string]> = [];
      walk(t, "", all);
      const hits = all.filter(([p, v]) => NAMES.test(v) && !ALLOWED.some((a) => a.test(p))).map(([p, v]) => `${p}: ${v.slice(0, 60)}`);
      expect(hits).toEqual([]);
    });
  }
  it("the screens' own text names none either (the airline in a letter comes from the parsed message)", () => {
    const hits: string[] = [];
    for (const f of [...tsx("web/src/screens"), ...tsx("web/src/ui")]) {
      const src = read(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
      for (const m of src.matchAll(/>([^<>{}]*\b(?:IndiGo|Air India|Akasa|SpiceJet|Vistara)\b[^<>{}]*)</g)) hits.push(`${f}: ${m[1]!.trim().slice(0, 50)}`);
      for (const m of src.matchAll(/"([^"\n]*\b(?:IndiGo|Air India|Akasa|SpiceJet|Vistara|6E ?\d{3,4})\b[^"\n]*)"/g)) {
        if (/^(import|from)/.test(m[1]!)) continue;
        hits.push(`${f}: ${m[1]!.slice(0, 50)}`);
      }
    }
    expect(hits).toEqual([]);
  });
});
