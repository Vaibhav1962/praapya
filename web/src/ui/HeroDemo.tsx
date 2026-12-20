import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { defaultRules } from "../../../rules";
import { boardLines } from "../lib/boardLines";
import { describeOutcome } from "../lib/describe";
import { prefersReducedMotion } from "../lib/flap";
import { fill } from "../lib/format";
import { codeForCity } from "../lib/iata";
import { HERO_FLIGHT, HERO_KEYS, HERO_TIME, heroRun } from "../lib/heroSample";
import { useLang } from "../state/lang";
import { Board } from "./Board";

const TYPE_MS = 22; // per character
const READ_MS = 420; // per underlined word
const HOLD_MS = 600; // a beat before the board flips

/** The message cut into plain and key-word segments, in order. */
function segments(message: string): { text: string; key: number | null }[] {
  const at = HERO_KEYS.map((k) => message.indexOf(k));
  const found = at.map((i, n) => ({ i, n })).filter((x) => x.i >= 0).sort((a, b) => a.i - b.i);
  const out: { text: string; key: number | null }[] = [];
  let pos = 0;
  for (const { i, n } of found) {
    if (i < pos) continue;
    if (i > pos) out.push({ text: message.slice(pos, i), key: null });
    out.push({ text: HERO_KEYS[n]!, key: n });
    pos = i + HERO_KEYS[n]!.length;
  }
  if (pos < message.length) out.push({ text: message.slice(pos), key: null });
  return out;
}

/**
 * The home page's hero: a sample message types itself in, its key words are underlined in yellow as they are read, and then the
 * departures board flips from the flight's status to what the rules say. It runs once, on load; with reduced motion it shows the
 * end state at once. The answer on the board is the engine's own, from the same pipeline a pasted message goes through.
 */
export function HeroDemo() {
  const { s, lang } = useLang();
  const navigate = useNavigate();
  const run = useMemo(() => heroRun(), []);
  const reduced = useMemo(() => prefersReducedMotion(), []);
  const msg = run.message;
  const parts = useMemo(() => segments(msg), [msg]);
  const [typed, setTyped] = useState(reduced ? msg.length : 0);
  const [read, setRead] = useState(reduced ? HERO_KEYS.length : 0);
  const [done, setDone] = useState(reduced);

  useEffect(() => {
    if (reduced) return;
    const timers: number[] = [];
    let n = 0;
    const typing = window.setInterval(() => {
      n += 1;
      setTyped(Math.min(n, msg.length));
      if (n >= msg.length) {
        window.clearInterval(typing);
        HERO_KEYS.forEach((_, k) => timers.push(window.setTimeout(() => setRead(k + 1), (k + 1) * READ_MS)));
        timers.push(window.setTimeout(() => setDone(true), HERO_KEYS.length * READ_MS + HOLD_MS));
      }
    }, TYPE_MS);
    return () => {
      window.clearInterval(typing);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [reduced, msg]);

  const decision = run.decision;
  const view = decision.status === "ok" ? describeOutcome(decision, lang, s, defaultRules) : null;
  const p = s.result.pass;
  const answer = view
    ? view.passNote && view.passAmount
      ? [`${p.refundPlus} ${view.passAmount}`, ...(view.passConditionShort ?? [])].join(" · ")
      : boardLines(view).map((l) => (typeof l === "string" ? l : l.text)).join(" · ")
    : s.result.title;
  const from = codeForCity(run.form.from);
  const to = codeForCity(run.form.to);
  const start = [{ text: [HERO_FLIGHT, from, to, HERO_TIME].join(" ") }, { text: s.start.demo.cancelled, tone: "cancelled" as const }];
  const startLabel = fill(s.start.demo.startLabel, { flight: HERO_FLIGHT, from, to, time: HERO_TIME });

  let shown = 0;
  return (
    <div className="hero-demo">
      <figure className="hero-demo__msg">
        <figcaption className="hero-demo__label">{s.start.demo.label}</figcaption>
        <blockquote className="hero-demo__text" lang="en" aria-label={msg}>
          <span aria-hidden="true">
            {parts.map((part, i) => {
              const from0 = shown;
              shown += part.text.length;
              const visible = Math.max(0, Math.min(part.text.length, typed - from0));
              const text = part.text.slice(0, visible);
              if (!text) return null;
              const marked = part.key !== null && read > part.key && visible === part.text.length;
              return part.key === null ? (
                <span key={i}>{text}</span>
              ) : (
                <mark key={i} className={`hero-demo__key${marked ? " hero-demo__key--read" : ""}`}>
                  {text}
                </mark>
              );
            })}
            {typed < msg.length && <span className="hero-demo__caret" />}
          </span>
        </blockquote>
      </figure>
      <Board
        size="hero"
        lines={done ? [answer] : start}
        flipKey={done ? "answer" : "start"}
        label={done ? fill(s.start.demo.endLabel, { answer }) : startLabel}
        className="hero-demo__board"
      />
      <p className="visually-hidden" role="status">
        {done ? fill(s.start.demo.endLabel, { answer }) : ""}
      </p>
      <div className="hero-demo__cta">
        <button type="button" className="btn btn--primary btn--auto" onClick={() => navigate("/paste", { state: { prefill: true } })}>
          {s.start.demo.tryIt}
        </button>
        <button type="button" className="btn btn--secondary btn--auto" onClick={() => navigate("/paste")}>
          {s.start.demo.pasteYours}
        </button>
      </div>
    </div>
  );
}
