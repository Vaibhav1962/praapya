import { useEffect, useLayoutEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { FEEDBACK_URL, DGCA_SOURCE_URL } from "../lib/links";
import { pageTitle } from "../lib/pageTitle";
import { useClaim } from "../state/claim";
import { useLang } from "../state/lang";

/** Where Back goes from each screen. Fixed parents, so a deep link still has somewhere to go. */
function parentOf(path: string, sampleDay: string | undefined, tracking: boolean): string | null {
  if (path === "/" || path === "/follow-up") return null;
  if (path === "/paste" || path === "/days" || path === "/how" || path === "/privacy") return "/";
  if (path === "/check") return "/paste";
  if (path === "/result") return sampleDay ? `/days/${sampleDay}` : "/check";
  if (path === "/reply") return tracking ? "/follow-up" : "/result";
  if (path === "/card" || path === "/claim" || path === "/reason") return "/result";
  if (path.startsWith("/days/")) return "/days";
  return "/";
}

/** Which of the five steps a screen is, or 0 where there is no stepper (the landing page, the counter card, the rest). */
export function stepOf(path: string): number {
  return ({ "/paste": 1, "/check": 2, "/result": 3, "/claim": 4, "/follow-up": 5 } as Record<string, number>)[path] ?? 0;
}

/**
 * The mark: a boarding pass with a notch on each side and a dashed tear line, carrying a P whose counter holds a paper plane
 * taking off. Red ticket, white P, marigold plane: the three things the app is about (a claim, a rule, a flight).
 */
export function LogoMark() {
  return (
    <svg className="logo__mark" viewBox="0 0 48 48" width="40" height="40" aria-hidden="true" focusable="false">
      <path d="M13 0h22a13 13 0 0 1 13 13v6a4 4 0 0 0 0 8v8a13 13 0 0 1-13 13H13A13 13 0 0 1 0 35v-8a4 4 0 0 0 0-8v-6A13 13 0 0 1 13 0Z" fill="var(--sky)"/>
      <path d="M42 8v32" stroke="#fff" strokeOpacity=".5" strokeWidth="1.6" strokeDasharray="1.2 3" strokeLinecap="round"/>
      <path d="M14.5 38V10.5H25a9 9 0 0 1 0 18H14.5" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
      <path transform="translate(26 22) scale(.84) translate(-26 -22)" d="M32 15.5 20.5 21l4.6 2.3.7 5.4 2.6-3.7 4.4 1.8z" fill="var(--marigold-fill)"/>
    </svg>
  );
}

export function Shell() {
  const { s, lang, setLang } = useLang();
  const { sample, ladder, clearAll } = useClaim();
  const [cleared, setCleared] = useState(false);
  const [asking, setAsking] = useState(false);
  const [menu, setMenu] = useState(false);
  const { pathname, key, state } = useLocation();
  const navigate = useNavigate();
  const tracking = !sample && Boolean(ladder.sent.customer_care);
  const parent = parentOf(pathname, sample?.dayId, tracking);

  // A new screen starts at the top. Without this the next screen opens at the previous one's scroll position.
  // A layout effect, so it happens before the page is painted (or before a view transition takes its snapshot).
  // Coming back from the counter card, the stub is where the eye is going, so bring it into view instead.
  useLayoutEffect(() => {
    const stub = (state as { from?: string } | null)?.from === "card" ? document.querySelector(".pass__stub") : null;
    if (stub) stub.scrollIntoView({ block: "center", behavior: "instant" });
    else window.scrollTo(0, 0);
    setMenu(false);
    // A new screen is announced to a screen reader and a keyboard: focus moves to its heading, without a scroll.
    const h1 = document.querySelector<HTMLElement>("main h1");
    if (h1) {
      h1.tabIndex = -1;
      h1.focus({ preventScroll: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  // The tab's title names the screen, in the language the person is reading, and follows a language change.
  useEffect(() => {
    document.title = pageTitle(pathname, s);
  }, [pathname, s]);
  const step = stepOf(pathname);
  // Only the stages this claim has. A sample has no letter to send and no follow-up (three stages); a real claim has a
  // letter (four) and gets a fifth, following it, once the letter is marked sent.
  const stages = s.stepper.steps.slice(0, sample ? 3 : tracking ? 5 : 4);
  const bare = pathname === "/card"; // the counter card fills the screen and has no header
  // "Track a claim" only when there is a claim to track (see `tracking` above); otherwise the link would bounce back.

  return (
    <div className="app">
      <div className="page">
        {!bare && (
          <header className="top">
            <div className="top__in">
              <Link to="/" className="logo" aria-label={s.appName}>
                <LogoMark />
                <span className="logo__text">
                  <span className="logo__name">{s.appName}</span>
                  <span className="logo__hi" lang="hi" aria-hidden="true">
                    प्राप्य
                  </span>
                </span>
              </Link>
              <div className="top__right">
                <button type="button" className="top__menu" aria-expanded={menu} aria-controls="top-nav" onClick={() => setMenu((v) => !v)}>
                  <span className="top__menu-label">{s.nav.menu}</span>
                  <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                    <path d="M3 6h14M3 10h14M3 14h14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                  </svg>
                </button>
                <nav id="top-nav" className={`top__nav${menu ? " top__nav--open" : ""}`} aria-label={s.nav.main}>
                  <NavLink to="/how" className="top__link">
                    {s.nav.how}
                  </NavLink>
                  <NavLink to="/days" className="top__link">
                    {s.nav.replay}
                  </NavLink>
                  {tracking && (
                    <NavLink to="/follow-up" className="top__link">
                      {s.nav.track}
                    </NavLink>
                  )}
                </nav>
                <div className="lang-switch" role="group" aria-label={s.langToggleLabel}>
                  <button type="button" className="lang-switch__opt" lang="hi" aria-pressed={lang === "hi"} onClick={() => setLang("hi")}>
                    हिंदी
                  </button>
                  <button type="button" className="lang-switch__opt" lang="en" aria-pressed={lang === "en"} onClick={() => setLang("en")}>
                    English
                  </button>
                </div>
              </div>
            </div>
            {step > 0 && step <= stages.length && (
              <nav className="stepper" aria-label={s.stepper.label}>
                <ol>
                  {stages.map((name, i) => {
                    const n = i + 1;
                    const state = n < step ? "done" : n === step ? "now" : "next";
                    return (
                      <li key={name} className={`stepper__step stepper__step--${state}`} aria-current={n === step ? "step" : undefined}>
                        <span className="stepper__n" aria-hidden="true" />
                        <span className="stepper__name">{name}</span>
                      </li>
                    );
                  })}
                </ol>
              </nav>
            )}
          </header>
        )}
        {!bare && parent && (
          <div className="crumb">
            <button type="button" className="back" onClick={() => (pathname === "/reply" && key !== "default" ? navigate(-1) : navigate(parent))}>
              ← {s.back}
            </button>
          </div>
        )}
        <Outlet />
        {!bare && (
          <footer className="foot">
            <div className="foot__in">
              <div className="foot__about">
                <p>{s.foot.disclaimer}</p>
                <p className="foot__tag" lang="hi">
                  {s.foot.tagline}
                </p>
              </div>
              <nav className="foot__links" aria-label={s.appName}>
                <Link to="/how" className="foot__link">
                  {s.nav.how}
                </Link>
                <Link to="/privacy" className="foot__link">
                  {s.foot.privacy}
                </Link>
                <a href={DGCA_SOURCE_URL} className="foot__link" target="_blank" rel="noopener noreferrer">
                  {s.foot.source}
                </a>
                <a href={FEEDBACK_URL} className="foot__link" target="_blank" rel="noopener noreferrer">
                  {s.foot.feedback}
                </a>
                {asking ? (
                  <span className="foot__ask" role="group" aria-label={s.foot.clear}>
                    <span>{s.foot.clearAsk}</span>
                    <span className="foot__ask-actions">
                      <button
                        type="button"
                        className="btn btn--primary btn--auto btn--small"
                        onClick={() => {
                          clearAll();
                          setAsking(false);
                          setCleared(true);
                          window.setTimeout(() => setCleared(false), 2000);
                          navigate("/");
                        }}
                      >
                        {s.foot.clearYes}
                      </button>
                      <button type="button" className="btn btn--secondary btn--auto btn--small" onClick={() => setAsking(false)}>
                        {s.foot.clearNo}
                      </button>
                    </span>
                  </span>
                ) : (
                  <button type="button" className="foot__link foot__clear" onClick={() => setAsking(true)}>
                    {s.foot.clear}
                  </button>
                )}
              </nav>
            </div>
            {cleared && (
              <div className="toast" role="status">
                {s.foot.cleared}
              </div>
            )}
          </footer>
        )}
      </div>
    </div>
  );
}
