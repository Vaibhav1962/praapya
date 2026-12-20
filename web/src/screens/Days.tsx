import { useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { defaultRules } from "../../../rules";
import { describeOutcome } from "../lib/describe";
import { fill, fmtDate, fmtTime } from "../lib/format";
import { codeForCity } from "../lib/iata";
import { dayById, passengerState, replayDays, replayRow, type ReplayDay } from "../lib/replay";
import { useClaim } from "../state/claim";
import { useLang } from "../state/lang";
import { Board } from "../ui/Board";
import { boardLines } from "../lib/boardLines";
import { prefersReducedMotion } from "../lib/flap";

const dayDate = (d: ReplayDay, lang: "en" | "hi") => fmtDate(`${d.date}T00:00`, lang).replace(/^\S+\s/, "") + ` ${d.date.slice(0, 4)}`;

/** The two real days, as a list. */
export function DaysList() {
  const { s, lang } = useLang();
  return (
    <main className="sheet">
      <h1>{s.days.title}</h1>
      <p>{s.days.intro}</p>
      <ul className="day-list">
        {replayDays().map((d) => (
          <li key={d.id}>
            <Link to={`/days/${d.id}`} className="day-row">
              <span className="day-row__title">{d.title[lang]}</span>
              <span className="day-row__date">{dayDate(d, lang)}</span>
              <span className="day-row__go">{s.days.replay}</span>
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
    <main className="sheet">
      <div className="dayhead">
        <h1>
          {day.title[lang]}, {dayDate(day, lang)}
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
        <p className="note">{s.days.banner.replace("{day}", day.title[lang])}</p>
        <ul className="replay-rows">
          {day.passengers.map((p, pi) => {
            const st = passengerState(day, p);
            if (st.decision.status !== "ok") return null;
            const view = describeOutcome(st.decision, lang, s, defaultRules);
            const row = replayRow(st.decision, lang, s);
            const title = `${fmtTime(p.received)} ${st.form.reason || s.days.noReason}`;
            const flightLine = [st.form.flightNumber, st.form.from && st.form.to ? fill(s.result.pass.route, { from: codeForCity(st.form.from), to: codeForCity(st.form.to) }) : ""].filter(Boolean).join(", ");
            return (
              <li key={p.id} ref={pi === 0 ? firstPassenger : undefined} className="replay-row">
                <div className="replay-row__who">
                  <span className="replay-row__avatar" aria-hidden="true">
                    {pi + 1}
                  </span>
                  <div className="replay-row__text">
                    <h3 className="replay-row__title">{title}</h3>
                    <p className="small">{flightLine}</p>
                    <button type="button" className="link-action" onClick={() => open(p.id)}>
                      {s.days.open}
                    </button>
                  </div>
                </div>
                <div className="replay-row__says">
                  <Board size="compact" lines={boardLines(view)} flipKey={round} flipDelayMs={pi * 700} />
                  {row?.detail && row.detail !== view.passCondition && <p className="replay-row__detail">{row.detail}</p>}
                  {view.passCite && <p className="replay-row__cites">{view.passTierId && <span className="para">{view.passTierId}</span>}<span className="para para--dark">{view.passCite}</span></p>}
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
