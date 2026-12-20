import { Link, useNavigate } from "react-router-dom";
import { ClipboardPaste, ListChecks, Smartphone, BadgeCheck, HelpCircle } from "lucide-react";
import { defaultRules } from "../../../rules";
import { fill, fmtRupees } from "../lib/format";
import { PROOF_SOURCE_URL } from "../lib/links";
import { useLang } from "../state/lang";
import { AwsDiagram } from "../ui/AwsDiagram";
import { HeroDemo } from "../ui/HeroDemo";

const STEP_ICONS = [ClipboardPaste, ListChecks, Smartphone] as const;

/**
 * The landing page. Every section shares one container and so one left edge: the hero (the promise on the left, one
 * orchestrated animation on the right), a line of proof, what you can ask for, how it works, what decides the cash, and what it is built on.
 */
export function Start() {
  const { s } = useLang();
  const navigate = useNavigate();
  const topCash = Math.max(...defaultRules.rules["cancel.cash"].tiers.map((x) => x.amount_inr));
  const amount = fmtRupees(topCash);
  const ask = s.start.ask;

  return (
    <main className="start">
      <section className="sec land" aria-labelledby="hero-title">
        <div className="land__copy">
          <h1 id="hero-title">{s.start.heroTitle}</h1>
          <p className="land__sub">{s.start.heroBody}</p>
          <div className="land__cta">
            <button type="button" className="btn btn--primary btn--auto" onClick={() => navigate("/paste", { state: { prefill: true } })}>
              {s.start.demo.tryIt}
            </button>
            <Link to="/paste" className="btn btn--secondary btn--auto">
              {s.start.demo.pasteYours}
            </Link>
          </div>
          <p className="land__rules">
            <BadgeCheck size={20} strokeWidth={1.75} aria-hidden="true" />
            {s.start.rulesDecide}
          </p>
        </div>
        <HeroDemo />
      </section>

      {PROOF_SOURCE_URL && (
        <p className="sec proof">
          {s.start.proof}{" "}
          <a href={PROOF_SOURCE_URL} target="_blank" rel="noopener noreferrer">
            {s.start.proofSource}
          </a>
        </p>
      )}

      <section className="sec home-ask" aria-labelledby="ask-title">
        <h2 id="ask-title">{ask.title}</h2>
        <ul className="home-ask__card">
          {ask.rows.map((row, i) => {
            const tone = i === 0 ? "sky" : i === 1 ? "marigold" : "leaf";
            return (
              <li key={row.title} className={`home-ask__row home-ask__row--${tone}`}>
                <span className="home-ask__title">{fill(row.title, { amount })}</span>
                {row.when && (
                  <span className={`chip ${i === 1 ? "chip--lilac" : "chip--sky"}`}>
                    {i === 1 && <HelpCircle size={14} strokeWidth={1.75} aria-hidden="true" />}
                    {row.when}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <p className="home-ask__after">{ask.after}</p>
      </section>

      <section className="sec steps" aria-labelledby="how-title">
        <h2 id="how-title">{s.start.stepsTitle}</h2>
        <ol className="steps__row">
          {s.start.steps.map((step, i) => {
            const Icon = STEP_ICONS[i]!;
            return (
              <li key={step.title} className="steps__item">
                <span className="steps__icon" aria-hidden="true">
                  <Icon size={20} strokeWidth={1.75} />
                </span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="sec decide" aria-labelledby="decide-title">
        <h2 id="decide-title">{s.start.decide.title}</h2>
        <p className="decide__note">{s.start.decideNote}</p>
        <div className="decide__branches">
          <div className="decide__card decide__card--marigold">
            <p className="decide__when">{s.start.decide.ownWhen}</p>
            <p className="decide__then">{fill(s.start.decide.ownThen, { amount })}</p>
          </div>
          <div className="decide__card decide__card--leaf">
            <p className="decide__when">{s.start.decide.outsideWhen}</p>
            <p className="decide__then">{s.start.decide.outsideThen}</p>
          </div>
        </div>
        <p className="small">{s.start.decide.unclear}</p>
      </section>

      <section className="sec built" aria-labelledby="built-title">
        <h2 id="built-title">{s.start.aws.title}</h2>
        <AwsDiagram />
        <p className="built__note">{s.start.aws.note}</p>
        <Link to="/how" className="how-link">
          {s.start.aws.more}
        </Link>
      </section>
    </main>
  );
}
