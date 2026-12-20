import { useState } from "react";
import { HelpCircle } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { statusText, summarize } from "../lib/departures";
import { passFigure } from "../lib/passFigure";
import { prefersReducedMotion } from "../lib/flap";
import { styleOf } from "../lib/entitlementStyle";
import { fill, fmtCardDate, fmtRupees, fmtTime, keepTogether } from "../lib/format";
import { buildCard } from "../lib/card";
import { cityName } from "../lib/places";
import { SpeakButton } from "../ui/SpeakButton";
import { CounterCard } from "../ui/CounterCard";
import { airportForCode, codeForCity, icaoForCode } from "../lib/iata";
import { checkSnapshot, listCheckApplies } from "../lib/cancelled";
import { isWeatherCase } from "../lib/weather";
import { stepClausesVerified } from "../lib/doNow";
import { decidingFacts, whatWouldChange } from "../lib/decides";
import { askRows, contactSatisfied, eitherOr, fareBoxFor, tiersOf, type AskRow } from "../lib/answer";
import { DGCA_SOURCE_URL } from "../lib/links";
import { KindTag } from "../ui/KindTag";
import { defaultRules } from "../../../rules";
import { dayById } from "../lib/replay";
import { useClaim } from "../state/claim";
import { useEvaluation } from "../state/evaluation";
import { useLang } from "../state/lang";
import { Button } from "../ui/Button";
import { ProofPanel } from "../ui/ProofPanel";
import { Pass, PassAmount, PassTop } from "../ui/Pass";
import { Fold } from "../ui/Fold";
import { ClaimPreview } from "../ui/ClaimPreview";
import { CancelledEvidence, WeatherEvidence } from "../ui/Evidence";
import { TrustLine } from "../ui/TrustLine";
import { ScopeNotes, ScopeNotice } from "../ui/ScopeNotice";
import { scopeOf } from "../lib/scope";

/** The paragraphs the "What you can still do" block names (3.10.3 is in the airport steps). */
const STILL_CLAUSES = ["3.10.4", "3.9.2", "3.9.3"];

export function Result() {
  const { s, lang } = useLang();
  const navigate = useNavigate();
  const { form, parsed, sample, ladder, sources, setField } = useClaim();
  // One rule open at a time.
  const [open, setOpen] = useState<string | null>(null);
  const { decision, source, facts } = useEvaluation();

  if (!parsed) return <Navigate to="/paste" replace />;
  // A route with neither end in India: the notice, and no amount.
  const scope = scopeOf(form);
  if (!scope.inScope) {
    return (
      <main className="sheet">
        <ScopeNotice page scope={scope} from={form.from} to={form.to} airline={form.airline} />
      </main>
    );
  }
  if (decision.status !== "ok") return <Navigate to="/check" replace />;

  const { view, steps, nothingOwed } = summarize(form, decision, lang, s);
  // The page names clause 3.10.3 when it offers the reason message, so that clause counts here too.
  // The "what you can still do" block names 3.10.3, 3.10.4, 3.9.2 and 3.9.3 too, so they count while it shows.
  const stillVerified = view.tone !== "none" || STILL_CLAUSES.every((id) => defaultRules.clauses[id]?.verified === true);
  const allVerified = view.allClausesVerified && stepClausesVerified(steps, defaultRules) && stillVerified;
  const clauseList = Object.values(defaultRules.clauses);
  const clauseTotal = clauseList.length;
  const verifiedCount = clauseList.filter((c) => c.verified).length;
  const fog = isWeatherCase(decision); // the reason the airline gave is weather or fog: the report is shown as evidence
  const fromCode = codeForCity(form.from);
  const toCode = codeForCity(form.to);
  const listed = checkSnapshot({
    flightNumber: form.flightNumber,
    dep: form.dep,
    event: decision.event,
    from: airportForCode(fromCode) ? fromCode : "",
    to: airportForCode(toCode) ? toCode : "",
  });
  const showList = listCheckApplies(listed);
  const sentence = view.tone === "none" && (view.noCashNote || view.passNote) ? (view.noCashNote ?? s.result.noCashTitle) : null;
  const tracking = !sample && Boolean(ladder.sent.customer_care);

  const R = s.result;
  const P = R.page;
  const rows = askRows(decision, view, s);
  const either = eitherOr(decision);
  const cashRow = fareBoxFor(decision);
  const contactOk = contactSatisfied(decision, facts.contactGiven);
  const reasonStep = steps.find((st) => st.id === "reason");
  const reasonLine = tiersOf(decision, view, s).reasonLine;
  const showCounter = !nothingOwed || Boolean(reasonStep && reasonStep.card);
  const hasVouchers = steps.some((st) => st.id === "vouchers");
  const goodToKnow = hasVouchers || Boolean(reasonLine) || contactOk;
  const changes = whatWouldChange(form, decision, lang, s, view.changes);

  const amountText = passFigure(view, decision, s).text;

  // What to say to the airline, with the DGCA clause behind each ask, in the language being read.
  const flightName = form.flightNumber.trim() || form.airline.trim();
  const places =
    form.from && form.to
      ? { from: form.from, to: form.to, fromBi: { en: cityName(form.from, "en"), hi: cityName(form.from, "hi") }, toBi: { en: cityName(form.to, "en"), hi: cityName(form.to, "hi") } }
      : {};
  const card = buildCard(decision, flightName, defaultRules, { ...places, ...(form.dep ? { date: { en: fmtCardDate(form.dep, "en"), hi: fmtCardDate(form.dep, "hi") } } : {}) });
  const writeLetter = () => (sample ? document.getElementById("claim-preview")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" }) : navigate("/claim"));

  /** One thing she can ask for: a tinted icon, the title, a lilac chip for the condition, and "Show rule", which opens the clause as a quote. */
  const askRow = (r: AskRow, i: number) => {
    const key = `ask-${i}`;
    const isOpen = open === key;
    const { tone, Icon } = styleOf(r.row.kind);
    return (
      <li key={key} className={`res-row res-row--${tone}`} style={{ ["--stagger" as string]: `${Math.min(i, 5) * 60}ms` }}>
        <button type="button" className="res-row__tap" aria-expanded={isOpen} aria-controls={`proof-${key}`} onClick={() => setOpen(isOpen ? null : key)}>
          <span className="res-row__icon" aria-hidden="true">
            <Icon size={20} strokeWidth={1.75} />
          </span>
          <span className="res-row__text">
            <span className="res-row__title">{r.row.title}</span>
            <span className="res-row__when">
              {r.when.length ? (
                r.when.map((w) => (
                  <span key={w} className="chip chip--lilac">
                    <HelpCircle size={14} strokeWidth={1.75} aria-hidden="true" />
                    {keepTogether(w)}
                  </span>
                ))
              ) : (
                P.always
              )}
            </span>
          </span>
          <span className="res-row__go">
            <span className="res-row__show">{isOpen ? R.proof.hide : R.proof.show}</span>
            <svg className="res-row__chev" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
              <path d="M4 7l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </button>
        <div className={`res-row__panel${isOpen ? " res-row__panel--open" : ""}`} {...(isOpen ? {} : { inert: true })}>
          <div className="res-row__panel-in">
            <p className="res-row__cite">{r.row.cite}</p>
            <ProofPanel id={`proof-${key}`} spec={r.row.proof} />
          </div>
        </div>
      </li>
    );
  };

  // Nothing open: the rows come from the rules file and the engine; what would change them is in Details.
  const nothingSection = (
    <section className="res-ask" aria-labelledby="nothing">
      <h2 id="nothing" className="res-h">
        {R.nothing.title}
      </h2>
      <ul className="res-card nothing__list">
        {view.rows
          .filter((x) => x.status !== "owed" && x.status !== "conditional")
          .map((x, i) => (
            <li key={i}>
              <span className="owed-row__title">{x.title}</span>
              <span className="owed-row__status">{keepTogether(x.statusLine)}</span>
            </li>
          ))}
      </ul>
    </section>
  );

  return (
    <main className="sheet result res">
      {sample && (
        <p className="sample-banner" role="note">
          {s.days.banner.replace("{day}", dayById(sample.dayId)?.title[lang] ?? "")}
        </p>
      )}

      <h1 className="res-title">{fill(P.heading, { flight: (form.flightNumber.trim() || form.airline.trim()).replace(/ /g, "\u00a0") })}</h1>

      <div className="res-cols" data-first-screen-end>
        <div className="res-main">
          <ScopeNotes scope={scope} delay={decision.event === "delay"} />

          {(reasonStep || either) && (
            <section className="res-now" aria-labelledby="now-title">
              <h2 id="now-title" className="res-h">
                {P.nowTitle}
              </h2>
              {reasonStep && (
                <ul className="res-card res-todo">
                  {reasonStep && (
                    <li>
                      <Link to="/reason" className="res-todo__row">
                        <span className="res-row__text">
                          <span className="res-row__title">{P.reasonLine}</span>
                          <span className="res-row__when">{P.reasonSub}</span>
                        </span>
                        <span className="res-row__go" aria-hidden="true">
                          <svg width="18" height="18" viewBox="0 0 18 18" focusable="false">
                            <path d="M7 4l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                      </Link>
                    </li>
                  )}
                </ul>
              )}
              {either && (
                <aside className="res-card res-callout" aria-labelledby="before-title">
                  <h3 id="before-title" className="res-callout__title">
                    {R.either.title}
                  </h3>
                  <p>{keepTogether(R.either.body)}</p>
                  <p className="res-callout__src">
                    <a href={DGCA_SOURCE_URL} target="_blank" rel="noopener noreferrer" className="res-link">
                      {s.foot.source}
                    </a>
                  </p>
                </aside>
              )}
            </section>
          )}

          {nothingOwed ? (
            nothingSection
          ) : (
            <section className="res-ask" aria-labelledby="ask-title">
              <h2 id="ask-title" className="res-h">
                {P.askTitle}
              </h2>
              <ul className="res-card res-rows">{rows.map(askRow)}</ul>
            </section>
          )}

          {showCounter && (
            <section className="res-say" aria-label={s.card.forStaff}>
              <div className="res-say__card">
                <CounterCard card={card} lang={lang} s={s} tone={view.tone} large={false} />
                <SpeakButton card={card} s={s} />
              </div>
              {!(sample && nothingOwed) && (
                <Button type="button" className="btn--auto btn--lg" onClick={writeLetter}>
                  {sample ? P.letterSample : P.letter}
                </Button>
              )}
            </section>
          )}

          {/* No cash: what is still open to her, beyond the rows above. */}
          {view.tone === "none" && (
            <section className="still" aria-labelledby="still">
              <h2 id="still" className="res-h">
                {R.still.title}
              </h2>
              <ul className="still__list">
                <li className="still__item">
                  <p className="still__title">{R.still.records.title}</p>
                  <KindTag kind="suggestion" quiet />
                  <p>{keepTogether(R.still.records.body)}</p>
                </li>
                <li className="still__item">
                  <p className="still__title">{R.still.grievance.title}</p>
                  <KindTag kind="rule" quiet />
                  <p>{keepTogether(R.still.grievance.body)}</p>
                </li>
              </ul>
            </section>
          )}

          {goodToKnow && (
            <Fold id="good" title={P.goodTitle} answer={P.goodAnswer}>
              <ul className="res-good">
                {hasVouchers && <li>{keepTogether(R.airport.vouchers)}</li>}
                {reasonLine && <li>{keepTogether(reasonLine)}</li>}
                {contactOk && (
                  <li>
                    {keepTogether(P.contactAssumed)}{" "}
                    <Link to="/check" className="res-link">
                      {P.contactChange}
                    </Link>
                  </li>
                )}
              </ul>
            </Fold>
          )}

          {/* A sample has no letter to send, so it shows the letter as a preview. */}
          {sample && !nothingOwed && (
            <div id="claim-preview">
              <ClaimPreview />
            </div>
          )}

          {/* One closed fold: the facts the answer rests on, what would change it, the limits, the rules version and the checker. */}
          <Fold id="details" title={R.details.title} answer={R.details.answer}>
            <p className="small">{s.decides.intro}</p>
            <ul className="decides__facts">
              {decidingFacts(form, sources, decision, lang, s).map((x) => (
                <li key={x.key} className="decides__fact">
                  <span className="decides__label">{x.label}</span>
                  <span className="decides__value">{keepTogether(x.value)}</span>
                  <KindTag kind="message" entered={x.origin === "entered"} missing={x.origin === null} quiet />
                </li>
              ))}
            </ul>
            {cashRow?.tierId && decision.event === "cancellation" && <p className="small">{fill(R.fareBox.basis, { tier: cashRow.tierId })}</p>}
            <h3 className="evidence__title">{s.decides.changesTitle}</h3>
            {changes.length === 0 ? (
              <p className="small">{s.decides.changesNone}</p>
            ) : (
              <ul className="decides__changes">
                {changes.map((c, i) => (
                  <li key={i} className="decides__change">
                    <span className="decides__when">{c.when}</span>
                    <span>{keepTogether(`${c.title}: ${c.statusLine}`)}</span>
                    <span className="para para--dark">{c.cite}</span>
                    <KindTag kind="rule" quiet />
                  </li>
                ))}
              </ul>
            )}
            {/* Evidence: labelled facts from other sources. They take no part in the decision above. The IndiGo list check
                is shown only when the flight is on the list's own date; on any other date the list says nothing. */}
            {(fog || showList) && (
              <>
                <h3 className="evidence__title">{s.evidence.title}</h3>
                <p className="small">{s.evidence.note}</p>
                {listCheckApplies(listed) && (
                  <>
                    <h4 className="evidence__title">{s.evidence.cancelled.title}</h4>
                    <KindTag kind="evidence" quiet />
                    <CancelledEvidence check={listed} route={form.from && form.to ? fill(R.pass.route, { from: fromCode, to: toCode }) : ""} />
                  </>
                )}
                {fog && (
                  <>
                    <h4 className="evidence__title">{s.evidence.weather.title}</h4>
                    <KindTag kind="evidence" quiet />
                    <WeatherEvidence icao={icaoForCode(fromCode)} dep={form.dep} />
                  </>
                )}
              </>
            )}
            <h3 className="evidence__title">{s.limits.title}</h3>
            <ul className="limits__list">
              <li>{fill(s.limits.version, { version: defaultRules._meta.rules_version })}</li>
              <li>{fill(allVerified ? s.limits.verified : s.limits.verifiedSome, { verified: verifiedCount, total: clauseTotal })}</li>
              <li>{s.limits.scope}</li>
            </ul>
            <ul className="limits__list">
              {s.limits.notCovered.map((t) => (
                <li key={t}>
                  {keepTogether(t)} <KindTag kind="not_covered" quiet />
                </li>
              ))}
            </ul>
            <TrustLine kind={allVerified ? "checked" : "review"}>{allVerified ? R.checked : R.unverified}</TrustLine>
            <p className="source-label" data-source={source}>
              {R.source[source]}
            </p>
            <p className="small">
              <Link to="/how" className="how-link">
                {s.how.link}
              </Link>
            </p>
          </Fold>
        </div>

        {/* The claim as a boarding pass: the flight on the tinted band, a perforated edge, then the stub with the amount, its condition and the letter button.
            Sticky on a wide screen; on a phone the stub's amount and button are a bar at the bottom of the screen. */}
        <Pass
          className={`pass--${view.tone}`}
          label={P.claimTitle}
          top={
            <PassTop
              flight={{ airline: form.airline, flight: form.flightNumber.trim() || form.airline.trim(), from: form.from, to: form.to, time: fmtTime(form.dep) }}
              status={statusText(decision, s, lang)}
            />
          }
        >
          <div className="pass__bar">
            <PassAmount view={view} amount={amountText} live />
            {!(sample && nothingOwed) && (
              <Button
                type="button"
                className="btn--auto pass__go"
                onClick={writeLetter}
              >
                {sample ? P.letterSample : P.letter}
              </Button>
            )}
          </div>
          {cashRow && (
            <div className="pass__fare">
              <label htmlFor="r-fare" className="pass__fare-label">
                {R.fareBox.label}
              </label>
              <input id="r-fare" inputMode="numeric" className="row__input" value={form.fare} onChange={(e) => setField("fare", e.target.value)} placeholder={s.confirm.farePlaceholder} />
              <p className="pass__hint">{R.fareBox.hint}</p>
            </div>
          )}
          <p className="pass__links">
            <Link to="/reply" className="res-link">
              {P.replied}
            </Link>
            {tracking && (
              <Link to="/follow-up" className="res-link">
                {R.next.trackTitle}
              </Link>
            )}
          </p>
          <p className="pass__legal">{s.disclaimer}</p>
        </Pass>
      </div>
    </main>
  );
}
