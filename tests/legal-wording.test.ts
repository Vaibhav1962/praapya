// Legal-safety wording: no screen promises an outcome, and the disclaimer is the same everywhere it appears.

import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { en } from "../web/src/strings/en";
import { hi } from "../web/src/strings/hi";

const DISCLAIMER =
  "Praapya is free and is not a law firm. It shows what DGCA's published rules say and helps you write your own letter. It does not represent you or send anything for you. For advice on your case, ask an advocate.";

function strings(o: unknown, path = ""): [string, string][] {
  if (typeof o === "string") return [[path, o]];
  if (Array.isArray(o)) return o.flatMap((v, i) => strings(v, `${path}[${i}]`));
  if (o && typeof o === "object") return Object.entries(o).flatMap(([k, v]) => strings(v, path ? `${path}.${k}` : k));
  return [];
}

const PROMISES = [/you will win/i, /guaranteed?/i, /you will (?:get|receive)\b/i, /\byou should\b/i];

describe("user-facing strings promise nothing", () => {
  for (const [name, tree] of [["en", en], ["hi", hi]] as const) {
    it(`${name}: no string promises an outcome or tells the passenger what they should do`, () => {
      for (const [path, text] of strings(tree)) for (const re of PROMISES) expect(text, `${name}.${path} matches ${re}`).not.toMatch(re);
    });
  }
  it("'legal advice' appears only as a statement that Praapya is not that", () => {
    for (const [path, text] of strings(en)) {
      if (!/legal advice/i.test(text)) continue;
      expect(text, path).toMatch(/not legal advice|isn[’']t legal advice|not a law firm/i);
    }
  });
});

// The rules say X; you can ask for it. Never "owed", never "certain", never an entitlement stated as a fact about her case.
const BANNED = [/\bowe[sd]?\b/i, /\bwin(s|ning)?\b/i, /\bcertain(ly)?\b/i, /you will win/i, /\bguarantee[sd]?\b/i, /\bentitled to\b/i, /check what i am owed/i, /what you are owed so far/i];

describe("no 'owed', 'certain', 'guaranteed' or 'entitled to' in what a person reads", () => {
  for (const [name, tree] of [["en", en], ["hi", hi]] as const) {
    it(`${name}: no UI string uses them`, () => {
      for (const [path, text] of strings(tree)) for (const re of BANNED) expect(text, `${name}.${path} matches ${re}`).not.toMatch(re);
    });
  }
  it("the two retitled lines are exactly as asked", () => {
    expect(en.start.check).toBe("See what the rules say");
    expect(en.result.title).toBe("What you can ask for");
    expect(en.confirm.liveTitle).toBe("What you can ask for");
  });
  it("the README and the WRITEUP do not use them either (a line that names the banned words to say a test scans for them is allowed)", () => {
    for (const f of ["README.md", "WRITEUP.md"]) {
      const lines = readFileSync(f, "utf8").split(/\r?\n/);
      lines.forEach((line, i) => {
        if (/a test scans/i.test(line)) return;
        for (const re of BANNED) expect(line, `${f}:${i + 1} matches ${re}`).not.toMatch(re);
      });
    }
  });
  it("the letter's own wording is the rules' wording: no 'owed' in any letter the app builds", () => {
    expect(readFileSync("web/src/lib/letter.ts", "utf8").replace(/\bnew Set\(\["owed", "conditional"\]\)/g, "")).not.toMatch(/"[^"\n]*\bowed\b[^"\n]*"/);
  });
});

// Page components are scanned too, not only the string tables: the home page, every screen and every shared piece of UI.
// Only what a person can read is checked: quoted text with a space in it, and the text between JSX tags. Comments and
// one-word code values such as the engine's status "owed" are not text on a page.
const COMPONENT_DIRS = ["web/src/screens", "web/src/ui", "web/src/lib"];
const stripComments = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");
function readableText(src: string): string[] {
  const code = stripComments(src);
  const quoted = [...code.matchAll(/"((?:[^"\\\r\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].map((m) => m[1] ?? m[2] ?? "").filter((x) => /\s/.test(x));
  const jsx = [...code.matchAll(/>([^<>{}\n]*[A-Za-z][^<>{}\n]*)</g)].map((m) => m[1] ?? "");
  return [...quoted, ...jsx];
}

describe("page components and UI helpers do not use the banned words either (home page, every screen, Hindi tables)", () => {
  const files = COMPONENT_DIRS.flatMap((d) => readdirSync(d).filter((f) => /\.tsx?$/.test(f)).map((f) => `${d}/${f}`));
  it("finds the home page and the screens", () => {
    expect(files).toContain("web/src/screens/Start.tsx");
    expect(files).toContain("web/src/screens/Result.tsx");
    expect(files.length).toBeGreaterThan(30);
  });
  for (const f of files) {
    it(`${f}: no readable text with 'owed', 'certain', 'guaranteed' or 'entitled to'`, () => {
      for (const text of readableText(readFileSync(f, "utf8"))) for (const re of BANNED) expect(text, `${f}: "${text}" matches ${re}`).not.toMatch(re);
    });
  }
  it("the home headline is the one asked for, in both languages", () => {
    expect(en.start.heroTitle).toBe("Flight cancelled? See what the rules let you ask for.");
    expect(hi.start.heroTitle).not.toMatch(/हक़/);
  });
  it("the replay section has one name everywhere", () => {
    expect(en.nav.replay).toBe("Replay a real day");
    expect(en.days.title).toBe("Replay a real day");
    expect(en.start.heroSecondary).toBe("Replay a real day");
    for (const x of [hi.nav.replay, hi.days.title, hi.start.heroSecondary]) expect(x).toBe("एक असली दिन दोबारा देखें");
  });
});

describe("the disclaimer", () => {
  it("is the exact text in the footer string", () => {
    expect(en.foot.disclaimer.replace(/’/g, "'")).toBe(DISCLAIMER);
  });
  it("has a Hindi version", () => {
    expect(hi.foot.disclaimer).toMatch(/लॉ फ़र्म/);
  });
  it("is in the WRITEUP, which has a Legal and privacy section", () => {
    const w = readFileSync("WRITEUP.md", "utf8").replace(/’/g, "'");
    expect(w).toContain(DISCLAIMER);
    expect(w).toMatch(/## Legal and privacy/);
    expect(w).toMatch(/aviationweather\.gov \(NOAA\/NWS\)/);
    expect(w).toMatch(/No personal data is stored on the server/);
  });
  it("is shown in the footer and on /how", () => {
    expect(readFileSync("web/src/ui/Shell.tsx", "utf8")).toContain("s.foot.disclaimer");
    expect(readFileSync("web/src/screens/HowItDecides.tsx", "utf8")).toContain("s.foot.disclaimer");
  });
});

describe("quoted clause text carries the DGCA link", () => {
  it.each(["ui/CounterCard.tsx", "screens/ReplyReader.tsx", "ui/ProofPanel.tsx"])("%s", (f) => {
    expect(readFileSync(`web/src/${f}`, "utf8")).toMatch(/DGCA_SOURCE_URL|c\.sourceUrl/);
  });
});
