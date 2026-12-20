// The one big figure of a boarding pass, said once: "Refund + up to ₹10,000". The result page, the home page's demo and
// the confirm preview all take it from here, so the same answer reads the same everywhere.

import type { Outcome } from "../../../rules";
import type { Strings } from "../strings/en";
import { fareBoxFor } from "./answer";
import type { ResultView } from "./describe";
import { fill, fmtRupees } from "./format";

export interface PassFigure {
  text: string;
  /** The rupee figure and the wording around it, so a demo can count the figure up from zero. */
  template?: string;
  inr?: number;
}

export function passFigure(view: ResultView, decision: Outcome, s: Strings): PassFigure {
  const P = s.result.page;
  const cashRow = fareBoxFor(decision);
  if (view.tone === "owed" && cashRow?.amount) {
    const upTo = cashRow.amount.upTo === true;
    const template = cashRow.withFullRefund ? (upTo ? P.refundPlusUpTo : P.refundPlusExact) : upTo ? P.upTo : P.exact;
    return { text: fill(template, { amount: fmtRupees(cashRow.amount.inr) }), template, inr: cashRow.amount.inr };
  }
  if (view.tone === "owed") return { text: view.passTitle };
  return { text: view.passStatus === "nothing_yet" ? P.nothingYet : P.noCash };
}
