import { useState } from "react";
import { tracedSpans, type CheckResult } from "../../../checker/check";
import { fill } from "../lib/format";
import { useLang } from "../state/lang";
import { BadgeCheck } from "lucide-react";

interface Props {
  text: string;
  check: CheckResult;
  usedStandard?: boolean;
  /** The sentence under the letter. */
  note?: string;
}

/** A letter with everything the checker traced underlined in green, and the three check lines. */
export function LetterView({ text, check, usedStandard, note }: Props) {
  const { s } = useLang();
  const c = s.claim;
  // The underlines are off until the person asks for them: the letter reads as a letter first.
  const [showChecks, setShowChecks] = useState(false);
  const parts: { text: string; traced: boolean }[] = [];
  let at = 0;
  for (const sp of showChecks ? tracedSpans(text) : []) {
    if (sp.start > at) parts.push({ text: text.slice(at, sp.start), traced: false });
    parts.push({ text: text.slice(sp.start, sp.end), traced: true });
    at = sp.end;
  }
  if (at < text.length) parts.push({ text: text.slice(at), traced: false });

  const n = check.numbers.checked;
  const q = check.quotes.checked;
  return (
    <div className="letterview">
      <div className="letterview__doc">
        <label className="switch">
          <input type="checkbox" role="switch" className="switch__input" checked={showChecks} onChange={(e) => setShowChecks(e.target.checked)} />
          <span className="switch__track" aria-hidden="true" />
          <span className="switch__text">
            {c.showChecks}
            <span className="switch__hint">{c.showChecksHint}</span>
          </span>
        </label>
        <div className="letter">
          {parts.map((p, i) => (p.traced ? <span key={i} className="trace">{p.text}</span> : <span key={i}>{p.text}</span>))}
        </div>
        <p className="small letter-note">{note ?? c.letterNote}</p>
        <p className="small letter-disclaimer">{s.disclaimer}</p>
      </div>
      <div className="checks" aria-live="polite">
        {usedStandard && <p className="note">{c.usedStandard}</p>}
        {check.ok ? (
          <ul className="checks__list">
            {[
              ...(n > 0 ? [n === 1 ? c.checkNumbersOne : fill(c.checkNumbers, { n })] : []),
              ...(q > 0 ? [q === 1 ? c.checkQuotesOne : fill(c.checkQuotes, { n: q })] : []),
              c.checkDetails,
            ].map((line, i) => (
              <li key={line} className="checks__row" style={{ ["--i" as string]: i }}>
                <BadgeCheck size={20} strokeWidth={1.75} aria-hidden="true" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="error" role="alert">
            {c.blocked}
          </p>
        )}
      </div>
    </div>
  );
}
