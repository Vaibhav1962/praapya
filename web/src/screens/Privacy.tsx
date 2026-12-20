import { Link } from "react-router-dom";
import { useState } from "react";
import { Eraser, Send, ShieldCheck, type LucideIcon } from "lucide-react";
import { DRAFT_DAYS, FOLLOWED_DAYS } from "../lib/store";
import { fill } from "../lib/format";
import { FEEDBACK_URL } from "../lib/links";
import { weatherLookupAvailable } from "../lib/weather";
import { useClaim } from "../state/claim";
import { useLang } from "../state/lang";
import { Button } from "../ui/Button";

/** Stays on your device: leaf. Can leave your device: sky. Clear it: coral. */
const SECTION_ICON: { Icon: LucideIcon; tone: "leaf" | "sky" | "coral" }[] = [
  { Icon: ShieldCheck, tone: "leaf" },
  { Icon: Send, tone: "sky" },
];

/** What is kept on the device, what can leave it, and how to clear it. The numbers are the store's own constants. */
export function Privacy() {
  const { s } = useLang();
  const { clearAll } = useClaim();
  const [asking, setAsking] = useState(false);
  const [cleared, setCleared] = useState(false);
  const p = s.privacy;
  return (
    <main className="sheet privacy">
      <h1>{p.title}</h1>
      <p>{p.intro}</p>
      {p.sections.map((sec, n) => (
        <section key={sec.title} className="privacy__block">
          <h2 className="privacy__title">
            <span className={`privacy__icon privacy__icon--${SECTION_ICON[n]?.tone ?? "leaf"}`} aria-hidden="true">
              {(() => {
                const Icon = SECTION_ICON[n]?.Icon ?? ShieldCheck;
                return <Icon size={20} strokeWidth={1.75} />;
              })()}
            </span>
            {sec.title}
          </h2>
          <ul className="privacy__list">
            {sec.items.map((it) => (
              <li key={it}>{fill(it, { draft: DRAFT_DAYS, followed: FOLLOWED_DAYS })}</li>
            ))}
            {/* "What can leave this device" is the last section: the weather lookup is listed only where it exists. */}
            {n === p.sections.length - 1 && weatherLookupAvailable() ? <li key="weather">{p.weatherLookup}</li> : null}
          </ul>
        </section>
      ))}
      <section className="privacy__block" aria-labelledby="clear-title">
        <h2 id="clear-title" className="privacy__title">
          <span className="privacy__icon privacy__icon--coral" aria-hidden="true">
            <Eraser size={20} strokeWidth={1.75} />
          </span>
          {p.clearTitle}
        </h2>
        <p>{p.clearBody}</p>
        {asking ? (
          <div className="privacy__confirm" role="group" aria-label={s.foot.clearAsk}>
            <p>{s.foot.clearAsk}</p>
            <div className="privacy__actions">
              <Button
                type="button"
                variant="secondary"
                className="btn--auto"
                onClick={() => {
                  clearAll();
                  setAsking(false);
                  setCleared(true);
                  window.setTimeout(() => setCleared(false), 2000);
                }}
              >
                {s.foot.clearYes}
              </Button>
              <button type="button" className="link-action" onClick={() => setAsking(false)}>
                {s.foot.clearNo}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <Button type="button" variant="secondary" className="btn--auto" onClick={() => setAsking(true)}>
              {s.foot.clear}
            </Button>
          </div>
        )}
      </section>
      {cleared && (
        <p className="toast" role="status">
          {s.foot.cleared}
        </p>
      )}
      <p>
        <Link to="/how" className="how-link">
          {p.aws}
        </Link>
      </p>
      <p>
        <a href={FEEDBACK_URL} className="how-link" target="_blank" rel="noopener noreferrer">
          {p.feedback}
        </a>
      </p>
    </main>
  );
}
