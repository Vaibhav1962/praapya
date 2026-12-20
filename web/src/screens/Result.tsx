import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { cellsFromForm, statusOf, summarize, type StatusKey } from "../lib/departures";
import { flipDuration, prefersReducedMotion, units } from "../lib/flap";
import { fill, fmtRupees, keepTogether } from "../lib/format";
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
import { FlightRow } from "../ui/Departures";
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

  // How the person got here decides what moves. From the start screen's board the row has already flipped
  // and is carried here; after confirming a message (or opening a replay) the row flips here, from ON TIME to
  // the engine's status. Reloading, going back, or reduced motion shows the final state at once.
  const location = useLocation();
  const navType = useNavigationType();
  const reduced = prefersReducedMotion();
  const entry = navType === "POP" ? null : ((location.state as { from?: string } | null)?.from ?? null);
  const entrance = !reduced && (entry === "board" || entry === "flip") ? entry : null;
  const finalStatus: StatusKey | null = statusOf(decision);
  type Stage = "flip" | "closed" | "open" | "settled";
  const [stage, setStage] = useState<Stage>(entrance === "flip" ? "flip" : entrance === "board" ? "closed" : "settled");
  const [shown, setShown] = useState<StatusKey | null>(entrance === "flip" ? "on_time" : finalStatus);
  useEffect(() => {
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    if (entrance === "flip") {
      at(250, () => setShown(finalStatus));
      const open = 250 + flipDuration(units(s.board.status.on_time.toLocaleUpperCase("en")), units(s.board.status[finalStatus ?? "cancelled"].toLocaleUpperCase("en"))) + 200;
      at(open, () => setStage("open"));
      at(open + 520, () => setStage("settled"));
    } else if (entrance === "board") {
      at(520, () => setStage("open"));
      at(1040, () => setStage("settled"));
    }
    return () => timers.forEach((t) => window.clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The counter card: a plain navigation. The board's flip is the page's one motion.
  function openCounter() {
    navigate("/card");
  }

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

  // The one big figure of the claim card, said once. Compensation with a full refund (3.3.2) is "Refund + up to ₹X"; the
  // cap becomes the exact amount once the fare is typed. A conditional amount keeps its condition on the line under it.
  const amountText = (() => {
    if (view.tone === "owed" && cashRow?.amount) {
      const money = fmtRupees(cashRow.amount.inr);
      const upTo = cashRow.amount.upTo === true;
      if (cashRow.withFullRefund) return fill(upTo ? P.refundPlusUpTo : P.refundPlusExact, { amount: money });
      return fill(upTo ? P.upTo : P.exact, { amount: money });
    }
    if (view.tone === "owed") return view.passTitle;
    return view.passStatus === "nothing_yet" ? P.nothingYet : P.noCash;
  })();
  const amountWhen = view.tone === "owed" ? (view.passConditionShort ?? []).join(" · ") : "";

  /** One thing she can ask for: a plain title, one muted line for when it applies, the clause chip, and a chevron that opens the clause and its source. */
  const askRow = (r: AskRow, i: number) => {
    const key = `ask-${i}`;
    const isOpen = open === key;
    return (
      <li key={key} className="res-row">
        <button type="button" className="res-row__tap" aria-expanded={isOpen} aria-controls={`proof-${key}`} onClick={() => setOpen(isOpen ? null : key)}>
          <span className="res-row__text">
            <span className="res-row__title">{r.row.title}</span>
            <span className="res-row__when">{r.when.length ? keepTogether(r.when.join(" · ")) : P.always}</span>
          </span>
          <span className="res-row__go">
            <span className="res-row__show">{isOpen ? R.proof.hide : R.proof.show}</span>
            <svg className="res-row__chev" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
              <path d="M4 7l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </button>
        {isOpen && (
          <>
            <p className="res-row__cite">
              <span className="res-chip">{r.row.cite}</span>
            </p>
            <ProofPanel id={`proof-${key}`} spec={r.row.proof} />
          </>
        )}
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

      <h1 className="visually-hidden">{P.heading}</h1>

      <div className="res-cols" data-first-screen-end>
        <div className="res-main">
          <ScopeNotes scope={scope} delay={decision.event === "delay"} />

          {(showCounter || reasonStep || either) && (
            <section className="res-now" aria-labelledby="now-title">
              <h2 id="now-title" className="res-h">
                {P.nowTitle}
              </h2>
              {(showCounter || reasonStep) && (
                <ul className="res-card res-todo">
                  {showCounter && (
                    <li>
                      <button type="button" className="res-todo__row" onClick={openCounter}>
                        <span className="res-row__text">
                          <span className="res-row__title">{R.airport.reason.card}</span>
                          <span className="res-row__when">{P.counterSub}</span>
                        </span>
                        <span className="res-row__go" aria-hidden="true">
                          <svg width="18" height="18" viewBox="0 0 18 18" focusable="false">
                            <path d="M7 4l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                      </button>
                    </li>
                  )}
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
                    <span className="res-chip">{R.either.reading}</span>{" "}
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

        {/* The claim as a boarding pass: the flight on the dark half, a perforated edge, then the stub with the amount, the condition and the letter button.
            Sticky on a wide screen; on a phone the stub's amount and button are a bar at the bottom of the screen. */}
        <aside className={`pass pass--${view.tone}`} aria-labelledby="claim-title">
          <div className="pass__top">
            {shown && <FlightRow row={cellsFromForm(form)} status={shown} note={nothingOwed ? s.board.nothingOwed : undefined} carry={entrance === "board" && stage !== "settled"} />}
          </div>
          <div className="pass__perf" aria-hidden="true" />
          <div className="pass__stub">
            <div className="pass__bar">
              <div className="pass__sum">
                <h2 id="claim-title" className="pass__label">
                  {P.claimTitle}
                </h2>
                <p className="pass__amount">{amountText}</p>
                {amountWhen && <p className="pass__when">{amountWhen}</p>}
                {view.tone === "none" && sentence && <p className="pass__when">{keepTogether(sentence)}</p>}
                {view.tone === "none" && view.passNote && <p className="pass__when">{keepTogether(view.passNote)}</p>}
                {view.tone === "none" && view.noCashNote && view.passNote === undefined && view.noCashBasis && <p className="pass__when">{view.noCashBasis}</p>}
              </div>
              {!(sample && nothingOwed) && (
                <Button
                  type="button"
                  className="btn--auto pass__go"
                  onClick={() => (sample ? document.getElementById("claim-preview")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" }) : navigate("/claim"))}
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
            <p className="pass__legal">
              {fill(P.rules, { version: defaultRules._meta.rules_version })} {s.disclaimer}
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
