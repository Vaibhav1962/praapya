import { Link } from "react-router-dom";
import { defaultRules } from "../../../rules";
import { fill, fmtRupees } from "../lib/format";
import { PROOF_SOURCE_URL } from "../lib/links";
import { useLang } from "../state/lang";
import { AwsDiagram } from "../ui/AwsDiagram";
import { HeroDemo } from "../ui/HeroDemo";

/**
 * The landing page: a live departures board as the hero (a sample message is read and the board flips to what the rules say),
 * one line of proof, the three steps, the one question that decides the cash, and what it is built on. Pasting a message is the
 * next screen (/paste); this page holds no input.
 */
export function Start() {
  const { s } = useLang();
  const topCash = Math.max(...defaultRules.rules["cancel.cash"].tiers.map((x) => x.amount_inr));
  const amount = fmtRupees(topCash);

  return (
    <main className="start">
      <section className="land" aria-labelledby="hero-title">
        <div className="land__in">
          <div className="land__copy">
            <h1 id="hero-title">{s.start.heroTitle}</h1>
            <p className="land__sub">{s.start.heroBody}</p>
          </div>
          <HeroDemo />
        </div>
      </section>

      {PROOF_SOURCE_URL && (
        <p className="proof">
          {s.start.proof}{" "}
          <a href={PROOF_SOURCE_URL} target="_blank" rel="noopener noreferrer">
            {s.start.proofSource}
          </a>
        </p>
      )}

      <section className="how" aria-labelledby="how-title">
        <div className="how__in">
          <h2 id="how-title" className="visually-hidden">
            {s.start.stepsTitle}
          </h2>
          <ol className="how__steps">
            {s.start.steps.map((step, i) => (
              <li key={step.title} className="how__step">
                <span className="how__n" aria-hidden="true">
                  {i + 1}
                </span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="decide" aria-labelledby="decide-title">
        <div className="decide__in">
          <h2 id="decide-title">{s.start.decide.title}</h2>
          <p className="decide__note">{s.start.decideNote}</p>
          <div className="decide__branches">
            <div className="decide__card">
              <p className="decide__when">{s.start.decide.ownWhen}</p>
              <p className="decide__then">{fill(s.start.decide.ownThen, { amount })}</p>
            </div>
            <div className="decide__card">
              <p className="decide__when">{s.start.decide.outsideWhen}</p>
              <p className="decide__then">{s.start.decide.outsideThen}</p>
            </div>
          </div>
          <p className="small">{s.start.decide.unclear}</p>
          <Link to="/paste" className="btn btn--primary btn--auto">
            {s.start.heroCta}
          </Link>
        </div>
      </section>

      <section className="built" aria-labelledby="built-title">
        <div className="built__in">
          <h2 id="built-title">{s.start.aws.title}</h2>
          <p className="built__note">{s.start.aws.note}</p>
          <AwsDiagram />
          <Link to="/how" className="how-link">
            {s.start.aws.more}
          </Link>
        </div>
      </section>
    </main>
  );
}
