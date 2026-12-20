import { useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { defaultRules } from "../../../rules";
import { describeOutcome } from "../lib/describe";
import { fmtDate, fmtTime } from "../lib/format";
import { statusText } from "../lib/departures";
import { passFigure } from "../lib/passFigure";
import { dayById, passengerState, replayDays, replayRow, type ReplayDay } from "../lib/replay";
import { useClaim } from "../state/claim";
import { useLang } from "../state/lang";
import { Board } from "../ui/Board";
import { Pass, PassAmount, PassTop } from "../ui/Pass";
import { prefersReducedMotion } from "../lib/flap";

const dayDate = (d: ReplayDay, lang: "en" | "hi") => fmtDate(`${d.date}T00:00`, lang).replace(/^\S+\s/, "") + ` ${d.date.slice(0, 4)}`;

/** "5 DEC 2025 · CREW SHORTAGE": the date and the event, as the mini board on a day's card. */
const dayBoard = (d: ReplayDay, lang: "en" | "hi") => `${dayDate(d, lang)} · ${lang === "en" ? d.title.en.replace(/^\S+\s+/, "") : d.title.hi}`;

/** The real days, as a two-column grid of cards: a mini board, what was reported, and a Replay button. */
export function DaysList() {
  const { s, lang } = useLang();
  return (
    <main className="sheet days">
      <h1>{s.days.title}</h1>
      <p className="days__intro">{s.days.intro}</p>
      <ul className="day-list">
        {replayDays().map((d) => (
          <li key={d.id} className="day-card">
            <Board size="compact" lines={[dayBoard(d, lang)]} />
            <p className="day-card__summary">{d.facts[0]?.text[lang]}</p>
            <Link to={`/days/${d.id}`} className="btn btn--secondary btn--auto">
              {s.days.replay}
            </Link>
          </li>
        ))}
      </ul>
      <p className="small">{s.disclaimer}</p>
    </main>
  );
}

/** One real day: its public facts, then each sample passenger's result from the real engine. */
export function DayReplay() {
  const { id } = useParams();
  const { s, lang } = useLang();
  const navigate = useNavigate();
  const { begin } = useClaim();
  const [round, setRound] = useState(0); // a tap on Replay flips every board again, one after another
  const firstPassenger = useRef<HTMLLIElement>(null);
  const day = id ? dayById(id) : undefined;
  if (!day) return <Navigate to="/days" replace />;

  // Replay: bring the first passenger to the top of the screen, then flip the boards in order, one after another.
  const replay = () => {
    firstPassenger.current?.scrollIntoView({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    setRound((n) => n + 1);
  };

  const open = (pid: string) => {
    const p = day.passengers.find((x) => x.id === pid)!;
    const st = passengerState(day, p);
    begin(p.message, st.parsed, st.form, st.sources, { dayId: day.id, passengerId: p.id });
    navigate("/result", { state: { from: "flip" } });
  };

  return (
    <main className="sheet days">
      <div className="dayhead">
        <h1>
          {dayDate(day, lang)}: {day.title[lang]}
        </h1>
        <button type="button" className="btn btn--secondary btn--auto" onClick={replay}>
          {s.days.replay}
        </button>
      </div>

      <section aria-labelledby="reported">
        <h2 id="reported" className="section-title">
          {s.days.factsTitle}
        </h2>
        <ul className="fact-list">
          {day.facts.map((f, i) => (
            <li key={i}>
              <p>{f.text[lang]}</p>
              <p className="small">
                {s.days.source}:{" "}
                <a href={f.source_url} target="_blank" rel="noopener noreferrer">
                  {f.source_title}
                </a>
              </p>
              {f.note && <p className="small">{f.note[lang]}</p>}
            </li>
          ))}
        </ul>
        <p className="small">{s.days.sourcesNote}</p>
      </section>

      <section aria-labelledby="sample-passengers">
        <h2 id="sample-passengers" className="section-title">
          {s.days.passengersTitle}
        </h2>
        <p className="days__note">{s.days.banner.replace("{day}", day.title[lang])}</p>
        <ul className="replay-rows">
          {day.passengers.map((p, pi) => {
            const st = passengerState(day, p);
            if (st.decision.status !== "ok") return null;
            const view = describeOutcome(st.decision, lang, s, defaultRules);
            const row = replayRow(st.decision, lang, s);
            const title = `${fmtTime(p.received)} ${st.form.reason || s.days.noReason}`;
            const status = statusText(st.decision, s, lang);
            const figure = passFigure(view, st.decision, s);
            return (
              <li key={p.id} ref={pi === 0 ? firstPassenger : undefined} className="replay-row">
                <div className="replay-row__text">
                  <h3 className="replay-row__title">{title}</h3>
                  <button type="button" className="link-action" onClick={() => open(p.id)}>
                    {s.days.open}
                  </button>
                </div>
                <div className={`replay-row__pass replay-row__pass--${view.tone}${round > 0 ? " is-replay" : ""}`} key={round} style={{ ["--reveal" as string]: `${pi * 150}ms` }}>
                  <Pass
                    className="pass--mini"
                    top={<PassTop level={3} flight={{ airline: st.form.airline, flight: st.form.flightNumber.trim() || st.form.airline.trim(), from: st.form.from, to: st.form.to, time: fmtTime(st.form.dep) }} status={status} />}
                  >
                    <PassAmount view={view} amount={figure.text} />
                    {row?.detail && row.detail !== view.noCashPass?.why && row.detail !== view.noCashNote && row.detail !== view.passCondition && row.detail !== view.passNote && <p className="replay-row__detail">{row.detail}</p>}
                  </Pass>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <p className="small">{s.disclaimer}</p>
    </main>
  );
}
