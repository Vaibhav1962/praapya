import { Link, useNavigate } from "react-router-dom";
import { BadgeCheck } from "lucide-react";
import { PROOF_SOURCE_URL } from "../lib/links";
import { useLang } from "../state/lang";
import { HeroDemo } from "../ui/HeroDemo";

/**
 * The landing page. Every section shares one container and so one left edge: the hero (the promise on the left, one
 * orchestrated animation on the right), and a line of proof when it has a source. Everything else is one tap away in the header.
 */
export function Start() {
  const { s } = useLang();
  const navigate = useNavigate();
  return (
    <main className="start">
      <section className="sec land" aria-labelledby="hero-title">
        <div className="land__copy">
          <h1 id="hero-title">{s.start.heroTitle}</h1>
          <p className="land__sub">{s.start.heroBody}</p>
          <div className="land__cta">
            <Link to="/paste" className="btn btn--primary btn--lg btn--auto">
              {s.start.demo.pasteYours}
            </Link>
            <button type="button" className="btn btn--secondary btn--small btn--auto" onClick={() => navigate("/paste", { state: { prefill: true } })}>
              {s.start.demo.tryIt}
            </button>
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
    </main>
  );
}
