// Samples go through the Confirm screen: prefilled, editable, with the fare box, so "up to" can become an exact amount.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { describeOutcome } from "../web/src/lib/describe";
import { defaultRules } from "../rules";
import { evaluate } from "../web/src/lib/form";
import { runSample, sampleList } from "../web/src/lib/samples";
import { en } from "../web/src/strings/en";
import { hi } from "../web/src/strings/hi";

const today = { y: 2026, m: 12, d: 18 };
const read = (p: string) => readFileSync(p, "utf8");

describe("a sample is a prefilled, editable form", () => {
  it("every sample fills the fields the engine needs and leaves the fare empty", () => {
    for (const smp of sampleList()) {
      const run = runSample(smp, today);
      expect(run.decision.status, smp.id).toBe("ok");
      expect(run.form.fare, smp.id).toBe("");
      expect(run.form.arr, smp.id).not.toBe("");
      expect(run.sources.arr, smp.id).toBe("entered");
    }
  });

  it("the cancellation sample says 'up to' with no fare, and gives an exact amount once a fare is typed", () => {
    const smp = sampleList().find((x) => runSample(x, today).form.event === "cancellation")!;
    const run = runSample(smp, today);
    if (run.decision.status !== "ok") throw new Error("expected a decision");
    const capped = describeOutcome(run.decision, "en", en, defaultRules);
    expect(capped.passCap).toBe(true);
    expect(capped.passAmount).toMatch(/^Up to /);

    const { decision } = evaluate({ ...run.form, fare: "4000" });
    if (decision.status !== "ok") throw new Error("expected a decision");
    const exact = describeOutcome(decision, "en", en, defaultRules);
    expect(exact.passCap).toBeUndefined();
    expect(exact.passAmount).not.toMatch(/^Up to /);
    expect(exact.passAmount).toContain("4,000");
  });

  it("the table amount is never lowered by a fare above it, and no rule or amount changed", () => {
    const smp = sampleList().find((x) => runSample(x, today).form.event === "cancellation")!;
    const run = runSample(smp, today);
    const high = evaluate({ ...run.form, fare: "99999" }).decision;
    const none = evaluate({ ...run.form, fare: "" }).decision;
    if (high.status !== "ok" || none.status !== "ok") throw new Error("expected decisions");
    const cash = (d: typeof high) => d.entitlements.find((e) => e.kind === "cash_compensation")!.amount!;
    expect(cash(high).inr).toBe(cash(none).inr);
    expect(cash(high).upTo).toBe(false);
    expect(cash(none).upTo).toBe(true);
  });
});

describe("the words", () => {
  it("'Enter your fare to see the exact amount', in both languages", () => {
    expect(en.result.enterFare).toBe("Enter your fare to see the exact amount");
    expect(hi.result.enterFare.length).toBeGreaterThan(10);
  });
});

describe("where the cap is shown, the prompt is too", () => {
  it("the Confirm screen's live board, the result and the counter screen", () => {
    expect(read("web/src/screens/Confirm.tsx")).toMatch(/live\?\.passCap && \([\s\S]*?s\.result\.enterFare/);
    // The result has the fare box itself, right under the answer: typing there updates the amount.
    expect(read("web/src/screens/Result.tsx")).toMatch(/id="r-fare"[\s\S]*?setField\("fare"/);
    // The counter card has no fare box: the fare is typed on the result (and the confirm screen), never on the card.
    expect(read("web/src/ui/CounterCard.tsx")).not.toContain("card-fare");
    expect(read("web/src/screens/Counter.tsx")).not.toContain("onFare");
  });
  it("the prompt on the other screens opens Confirm with the fare box focused", () => {
    expect(read("web/src/screens/Confirm.tsx")).toMatch(/focus === "fare"/);
    expect(read("web/src/screens/Confirm.tsx")).toContain('getElementById("f-fare")?.click()');
    // Add or Edit turns the value into its field and puts the cursor in it.
    expect(read("web/src/ui/EditValue.tsx")).toMatch(/querySelector<HTMLElement>\("input, select"\)\?\.focus\(\)/);
  });
});

describe("the paste screen has no sample content", () => {
  const src = read("web/src/screens/Paste.tsx");
  it("has no sample chips and no invented departures board; the box is empty unless the person chose the sample", () => {
    expect(src).not.toMatch(/sampleList|runSample|DepartureBoard|departureRows|pp__samples/);
    // empty on a fresh visit: the claim starts with no message. The sample goes in only from "Try it with a sample message" on the home page or the "Use a sample message" link.
    expect(src).toContain("prefill ? heroMessage() : claim.message");
    expect(src).toContain("s.start.useSample");
    expect(src).toContain("s.start.messagePlaceholder");
  });
  it("asks plainly for the message or a screenshot, in both languages", () => {
    expect(en.start.pasteHint).toMatch(/Paste the SMS, WhatsApp or email text, or upload a screenshot/);
    expect(hi.start.pasteHint.length).toBeGreaterThan(20);
  });
});
