import { useEffect, useState } from "react";
import { Volume2, Square } from "lucide-react";
import type { CardModel } from "../lib/card";
import { speech, speechLines, type SpeechAvailability } from "../lib/speech";
import type { Strings } from "../strings/en";

/**
 * A round speaker button that speaks the message in Hindi (the AWS voice, with the browser's as the fallback), whichever
 * language is shown. It never plays by itself; pressing it again while it plays stops it.
 */
export function SpeakButton({ card, s }: { card: CardModel; s: Strings }) {
  const [voice, setVoice] = useState<SpeechAvailability | "checking">("checking");
  const [state, setState] = useState<"idle" | "preparing" | "playing">("idle");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    void speech.availability().then((a) => live && setVoice(a));
    return () => {
      live = false;
      speech.stop();
    };
  }, []);

  if (voice === "checking") return null;
  const label = state === "playing" ? s.card.playing : state === "preparing" ? s.card.preparingBtn : s.card.playHindi;

  async function toggle() {
    if (state !== "idle") {
      speech.stop();
      setState("idle");
      return;
    }
    setFailed(false);
    setState("preparing");
    const started = window.setTimeout(() => setState("playing"), 900);
    try {
      await speech.speak(speechLines(card));
    } catch {
      setFailed(true);
    } finally {
      window.clearTimeout(started);
      setState("idle");
    }
  }

  return (
    <>
      <button
        type="button"
        className={`speak${state === "playing" ? " speak--on" : ""}`}
        aria-label={label}
        title={label}
        aria-busy={state === "preparing"}
        disabled={!voice.available}
        aria-describedby={!voice.available || failed ? "speak-note" : undefined}
        onClick={() => void toggle()}
      >
        {state === "idle" ? <Volume2 size={22} strokeWidth={1.75} aria-hidden="true" /> : <Square size={16} strokeWidth={2} fill="currentColor" aria-hidden="true" />}
      </button>
      {(!voice.available || failed) && (
        <p id="speak-note" className="speak__note" role="status">
          {failed ? s.card.speakFailed : voice.reason === "unsupported" ? s.card.speechUnsupported : s.card.noHindiVoice}
        </p>
      )}
    </>
  );
}
