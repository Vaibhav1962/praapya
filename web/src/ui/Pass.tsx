import type { ReactNode } from "react";
import { PlaneTakeoff } from "lucide-react";
import type { ResultView } from "../lib/describe";
import { codeForCity } from "../lib/iata";
import { cityName } from "../lib/places";
import { useLang } from "../state/lang";

export interface PassFlight {
  airline: string;
  flight: string;
  from: string;
  to: string;
  /** "06:40" */
  time: string;
}

/**
 * The top band of a boarding pass: the airline and flight, DEL to BOM with the city under each code (in the language being
 * read), the departure time, and the status as a coral chip ("Cancelled", "Delayed 6h 30m"). Coral is for status and nothing else.
 */
export function PassTop({ flight, status, level = 3 }: { flight: PassFlight; status: string; level?: 2 | 3 }) {
  const { lang } = useLang();
  const from = flight.from ? codeForCity(flight.from) : "";
  const to = flight.to ? codeForCity(flight.to) : "";
  const Heading = `h${level}` as "h2" | "h3";
  const name = [flight.airline && flight.flight.startsWith(flight.airline) ? "" : flight.airline, flight.flight].filter(Boolean).join(" ");
  return (
    <div className="pass__top">
      <div className="pass__id">
        <Heading className="pass__flight">{name}</Heading>
        {status && <span className="chip chip--coral">{status}</span>}
      </div>
      {from && to && (
        <div className="pass__route">
          <p className="pass__city">
            <b>{from}</b>
            <span>{cityName(from, lang)}</span>
          </p>
          <PlaneTakeoff className="pass__plane" size={20} strokeWidth={1.75} aria-hidden="true" />
          <p className="pass__city">
            <b>{to}</b>
            <span>{cityName(to, lang)}</span>
          </p>
          {flight.time && <p className="pass__time">{flight.time}</p>}
        </div>
      )}
    </div>
  );
}

interface AmountProps {
  view: ResultView;
  /** The figure as shown: "Refund + up to ₹10,000". */
  amount: string;
  /** Rendered as the one place the page's amount is announced to a screen reader. */
  live?: boolean;
}

/**
 * What the stub says. Every conditional amount carries its condition next to it, as a lilac chip; the no-cash cases say so
 * outright, with one line why and what she can still ask for. This one component is the pass, the bottom bar and the confirm preview.
 */
export function PassAmount({ view, amount, live }: AmountProps) {
  const { s } = useLang();
  const P = s.result.pass;
  const condition = view.tone === "owed" ? (view.passConditionShort ?? []) : [];

  if (view.noCashPass || view.passStatus === "no_cash") {
    const none = view.noCashPass;
    const title = none?.title ?? P.noCashCase;
    const why = none?.why ?? [view.noCashNote, view.passNote].filter(Boolean)[0] ?? P.noCashWhy;
    const still = none?.still ?? (view.stillOwed ? [view.stillOwed] : []);
    return (
      <div className="pass__sum pass__sum--none">
        <p className="pass__amount pass__amount--none" aria-live={live ? "polite" : undefined}>
          {title}
        </p>
        <p className="pass__why">{why}</p>
        {still.length > 0 && (
          <p className="pass__still">
            <span>{P.stillAsk}</span>{" "}
            {still.map((t) => (
              <span key={t} className="chip chip--leaf">
                {t}
              </span>
            ))}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="pass__sum">
      <p className="pass__amount" aria-live={live ? "polite" : undefined}>
        {amount}
      </p>
      {condition.length > 0 && (
        <p className="pass__cond">
          {condition.map((c) => (
            <span key={c} className="chip chip--lilac">
              {c}
            </span>
          ))}
        </p>
      )}
      {view.passNote && <p className="pass__why">{view.passNote}</p>}
    </div>
  );
}

/** The pass: the top band, the perforated edge with a notch on each side, then the stub. The one shadow in the app. */
export function Pass({ top, children, className, label }: { top: ReactNode; children: ReactNode; className?: string; label?: string }) {
  return (
    <aside className={`pass${className ? ` ${className}` : ""}`} aria-label={label}>
      {top}
      <div className="pass__perf" aria-hidden="true" />
      <div className="pass__stub">{children}</div>
    </aside>
  );
}
