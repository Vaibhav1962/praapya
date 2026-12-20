import { BedDouble, Coffee, IndianRupee, RotateCcw, type LucideIcon } from "lucide-react";
import { DGCA_SOURCE_URL } from "../lib/links";
import type { CardAsk, CardModel } from "../lib/card";
import { fill } from "../lib/format";
import type { Lang } from "../lib/format";
import type { Strings } from "../strings/en";

interface Props {
  card: CardModel;
  lang: Lang;
  s: Strings;
  /** "owed" (the sodium state) or "none" (grey), the same two states as the pass. */
  tone: string;
  large: boolean;
}

/** The icon and colour each ask carries, the same as its row on the result page. */
const ASK_STYLE: Record<CardAsk["id"], { tone: "sky" | "marigold" | "leaf"; Icon: LucideIcon }> = {
  refund: { tone: "sky", Icon: RotateCcw },
  either: { tone: "marigold", Icon: IndianRupee },
  meals: { tone: "leaf", Icon: Coffee },
  hotel: { tone: "leaf", Icon: BedDouble },
};

/**
 * The exact clause behind an ask, from the DGCA document, shown in full under it: a quote with a 3px left border in the ask's colour,
 * and the link to the PDF. The official wording is English; read in Hindi, a line says so.
 */
function Clause({ ask, lang, s }: { ask: CardAsk; lang: Lang; s: Strings }) {
  if (!ask.quote) return null;
  const q = ask.quote;
  return (
    <div className="ask__quote">
      <blockquote lang="en">“{q.text}”</blockquote>
      <p className="ask__cite">
        <span lang="en">{fill(s.card.quoteFrom, { id: q.clauseId })}</span>{" "}
        <a href={DGCA_SOURCE_URL} target="_blank" rel="noopener noreferrer">
          {s.foot.source}
        </a>
      </p>
      {lang === "hi" && <p className="ask__note">{s.card.clauseNote}</p>}
    </div>
  );
}

/**
 * What to say to the airline, in one language at a time, on the result page: what happened and the amount with its condition, then
 * each thing to ask for with the DGCA clause that backs it, in full. It takes everything it shows as props, so a test can render it
 * in each language.
 */
export function CounterCard({ card, lang, s, tone, large }: Props) {
  return (
    <article className={`card card--${tone}${large ? " card--large" : ""}`} lang={lang}>
      <div className="card__grid">
        <section className="card__facts" aria-labelledby="card-headline">
          <p className="card__for">{s.card.forStaff}</p>
          <h2 id="card-headline" className="card__headline">
            {card.headline[lang]}
          </h2>
          {card.amount && (
            <div className="card__amount">
              <p className="card__big">{card.amount.big[lang]}</p>
              {card.amount.when.length > 0 && (
                <p className="card__amount-when">
                  {card.amount.when.map((w) => (
                    <span key={w.en} className="chip chip--lilac">
                      {w[lang]}
                    </span>
                  ))}
                </p>
              )}
            </div>
          )}
        </section>

        <section className="card__asks" aria-labelledby="card-asks-title">
          <h3 id="card-asks-title" className="card__asks-title">
            {s.card.askTitle}
          </h3>
          <ul className="card__cards">
            {card.asks.map((a) => {
              const { tone, Icon } = ASK_STYLE[a.id];
              return (
              <li key={a.id} className={`ask ask--${tone}`}>
                <span className="ask__icon" aria-hidden="true">
                  <Icon size={20} strokeWidth={1.75} />
                </span>
                <p className="ask__ask">{a.ask[lang]}</p>
                <p className="ask__why">
                  <span>{a.why[lang]}</span>
                  <span className="ask__ref" lang="en">
                    {a.ref}
                  </span>
                </p>
                {a.when.length > 0 && (
                  <p className="ask__when">
                    {a.when.map((w) => (
                      <span key={w.en} className="chip chip--lilac">
                        {w[lang]}
                      </span>
                    ))}
                  </p>
                )}
                <Clause ask={a} lang={lang} s={s} />
              </li>
              );
            })}
          </ul>
        </section>
      </div>
    </article>
  );
}
