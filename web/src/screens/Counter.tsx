import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { Navigate, useNavigate } from "react-router-dom";
import { prefersReducedMotion } from "../lib/flap";
import { defaultRules } from "../../../rules";
import { buildCard } from "../lib/card";
import { describeOutcome } from "../lib/describe";
import { fmtCardDate } from "../lib/format";
import { cityName } from "../lib/places";
import { Volume2 } from "lucide-react";
import { evaluate } from "../lib/form";
import { speech, speechLines, type SpeechAvailability } from "../lib/speech";
import { Button } from "../ui/Button";
import { useClaim } from "../state/claim";
import { useEvaluation } from "../state/evaluation";
import { CounterCard } from "../ui/CounterCard";
import { useLang } from "../state/lang";

/** Keeps the screen awake while the card is open, where the browser allows it. */
function useScreenAwake() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const request = async () => {
      try {
        const l = await navigator.wakeLock?.request("screen");
        if (cancelled) await l?.release();
        else lock = l ?? null;
      } catch {
        /* not supported or refused: the card still works */
      }
    };
    void request();
    const again = () => {
      if (document.visibilityState === "visible") void request();
    };
    document.addEventListener("visibilitychange", again);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", again);
      void lock?.release().catch(() => undefined);
    };
  }, []);
}

/**
 * The pass made large, for the airline staff, in one language at a time: the app's language (the toggle here and the one in
 * the header are the same setting, kept on the device). "Play in Hindi" speaks Hindi whichever language is shown. Sodium when
 * something is owed, grey when it is not, the same two states as the pass.
 */
export function Counter() {
  const { s, lang, setLang } = useLang();
  const navigate = useNavigate();
  const [large, setLarge] = useState(false);
  const { form, parsed } = useClaim();
  const { decision } = useEvaluation();
  useScreenAwake();

  // The voice is the browser's, behind a provider that Polly can replace. It never plays by itself.
  const [voice, setVoice] = useState<SpeechAvailability | "checking">("checking");
  const [playing, setPlaying] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [playFailed, setPlayFailed] = useState(false);
  useEffect(() => {
    let live = true;
    void speech.availability().then((a) => live && setVoice(a));
    return () => {
      live = false;
      speech.stop();
    };
  }, []);

  // Back undoes the tear: the card shrinks back into the stub, which settles onto the pass (Result.tsx). Without
  // view transitions, or with reduced motion, it just returns to the result.
  function back() {
    const doc = document as Document & { startViewTransition?: (update: () => void) => unknown };
    if (prefersReducedMotion() || !doc.startViewTransition) {
      navigate("/result");
      return;
    }
    doc.startViewTransition(() => flushSync(() => navigate("/result", { state: { from: "card" } })));
  }

  if (!parsed) return <Navigate to="/paste" replace />;
  if (decision.status !== "ok") return <Navigate to="/check" replace />;

  const flight = form.flightNumber.trim() || form.airline.trim();
  const dateBi = form.dep ? { en: fmtCardDate(form.dep, "en"), hi: fmtCardDate(form.dep, "hi") } : undefined;
  const places = form.from && form.to ? { from: form.from, to: form.to, fromBi: { en: cityName(form.from, "en"), hi: cityName(form.from, "hi") }, toBi: { en: cityName(form.to, "en"), hi: cityName(form.to, "hi") } } : {};
  const card = buildCard(decision, flight, defaultRules, { ...places, ...(dateBi ? { date: dateBi } : {}) });
  const cardView = describeOutcome(decision, lang, s, defaultRules);
  const tone = cardView.tone;

  return (
    <main className="counter">
      <div className="counter__bar">
        <button type="button" className="counter__back" aria-label={s.back} onClick={back}>
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" focusable="false">
            <path d="M13 4l-7 7 7 7M6 11h11" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="lang-switch" role="group" aria-label={s.card.mainLanguage}>
          <button type="button" className="lang-switch__opt" lang="hi" aria-pressed={lang === "hi"} onClick={() => setLang("hi")}>
            हिंदी
          </button>
          <button type="button" className="lang-switch__opt" lang="en" aria-pressed={lang === "en"} onClick={() => setLang("en")}>
            English
          </button>
        </div>
        <button type="button" className="counter__large" aria-pressed={large} onClick={() => setLarge((v) => !v)}>
          {large ? s.card.normal : s.card.larger}
        </button>
        {/* Large, next to the language switch, and in reach however far the card is scrolled. It never plays by itself; while it plays it shows a waveform. */}
        {voice !== "checking" && (
          <Button
            type="button"
            className={`btn--auto counter__play${playing ? " counter__play--on" : ""}`}
            disabled={!voice.available}
            aria-describedby={!voice.available ? "card-voice-why" : undefined}
            aria-busy={preparing}
            onClick={async () => {
              if (playing || preparing) {
                speech.stop();
                setPlaying(false);
                setPreparing(false);
                return;
              }
              setPlayFailed(false);
              setPreparing(true);
              // The first request to the voice takes a moment: "Preparing…" until the sound has had time to start.
              const started = window.setTimeout(() => {
                setPreparing(false);
                setPlaying(true);
              }, 900);
              try {
                await speech.speak(speechLines(card));
              } catch {
                setPlayFailed(true);
              } finally {
                window.clearTimeout(started);
                setPlaying(false);
                setPreparing(false);
              }
            }}
          >
            {playing ? (
              <span className="counter__wave" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
            ) : preparing ? (
              <span className="counter__spin" aria-hidden="true" />
            ) : (
              <Volume2 size={22} strokeWidth={1.75} aria-hidden="true" />
            )}
            <span className="counter__play-text">{playing ? s.card.playing : preparing ? s.card.preparingBtn : s.card.playHindi}</span>
          </Button>
        )}
      </div>

      <CounterCard card={card} lang={lang} s={s} tone={tone} large={large} />

      <div className="card__audio">
        {voice === "checking" ? (
          <p className="card__note" role="status">
            {s.card.preparing}
          </p>
        ) : (
          <>
            {!voice.available && (
              <p id="card-voice-why" className="card__note" role="status">
                {voice.reason === "unsupported" ? s.card.speechUnsupported : s.card.noHindiVoice}
              </p>
            )}
            {playFailed && (
              <p className="card__note" role="alert">
                {s.card.speakFailed}
              </p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
