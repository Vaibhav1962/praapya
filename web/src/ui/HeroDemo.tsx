import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Plane } from "lucide-react";
import { defaultRules } from "../../../rules";
import { statusText } from "../lib/departures";
import { describeOutcome } from "../lib/describe";
import { prefersReducedMotion } from "../lib/flap";
import { fill, fmtRupees, fmtTime } from "../lib/format";
import { HERO_FLIGHT, HERO_KEYS, heroRun } from "../lib/heroSample";
import { passFigure } from "../lib/passFigure";
import { useLang } from "../state/lang";
import { Pass, PassAmount, PassTop } from "./Pass";

/** What each underlined word is: the status in coral, the flight and route in sky, the reason in lilac, the time in ink. */
const KEY_TONES = ["sky", "sky", "sky", "coral", "lilac", "ink"] as const;

const KEY_MS = 120; // between one underline and the next
const BUBBLE_MS = 300;
const PATH_MS = 900;
const PASS_MS = 400;
const COUNT_MS = 700;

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
 * The home page's hero, one orchestrated animation of about three seconds that runs once: the sample message arrives as a
 * text bubble, six key words are underlined in their colours, a dotted flight path draws from DEL to BOM with a plane on it,
 * and the boarding pass rises in, its amount counting up and its condition appearing last. A click, tap or key skips to the end,
 * and with reduced motion the end state is shown at once. The answer is the engine's own, from the same pipeline a pasted message goes through.
 */
export function HeroDemo() {
  const { s, lang } = useLang();
  const run = useMemo(() => heroRun(), []);
  const reduced = useMemo(() => prefersReducedMotion(), []);
  const parts = useMemo(() => segments(run.message), [run.message]);
  const keyCount = HERO_KEYS.length;

  const [read, setRead] = useState(reduced ? keyCount : 0);
  const [path, setPath] = useState(reduced);
  const [pass, setPass] = useState(reduced);
  const [counted, setCounted] = useState<number | null>(null);
  const [chip, setChip] = useState(reduced);
  const [done, setDone] = useState(reduced);
  const timers = useRef<number[]>([]);
  const raf = useRef(0);

  const finish = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    cancelAnimationFrame(raf.current);
    setRead(keyCount);
    setPath(true);
    setPass(true);
    setCounted(null);
    setChip(true);
    setDone(true);
  }, [keyCount]);

  const decision = run.decision.status === "ok" ? run.decision : null;
  const view = useMemo(() => (decision ? describeOutcome(decision, lang, s, defaultRules) : null), [decision, lang, s]);
  const figure = useMemo(() => (decision && view ? passFigure(view, decision, s) : null), [decision, view, s]);

  useEffect(() => {
    if (reduced || !figure) return;
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
    for (let k = 0; k < keyCount; k++) at(BUBBLE_MS + 200 + k * KEY_MS, () => setRead(k + 1));
    const pathAt = BUBBLE_MS + 200 + keyCount * KEY_MS;
    at(pathAt, () => setPath(true));
    const passAt = pathAt + PATH_MS - 200;
    at(passAt, () => setPass(true));
    const countAt = passAt + PASS_MS;
    at(countAt, () => {
      const start = performance.now();
      const total = figure.inr ?? 0;
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / COUNT_MS);
        setCounted(Math.round(total * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf.current = requestAnimationFrame(step);
        else setCounted(null);
      };
      raf.current = requestAnimationFrame(step);
    });
    at(countAt + COUNT_MS, () => {
      setChip(true);
      setDone(true);
    });
    const onKey = () => finish();
    window.addEventListener("keydown", onKey, { once: true });
    return () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      cancelAnimationFrame(raf.current);
      window.removeEventListener("keydown", onKey);
    };
    // The animation runs once, when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!decision || !view || !figure) return null;
  const f = run.form;
  const amount = counted !== null && figure.template ? fill(figure.template, { amount: fmtRupees(counted) }) : figure.text;

  return (
    <div className={`hero-demo${done ? " is-done" : ""}${chip ? " is-chip" : ""}`} onClick={() => !done && finish()}>
      <figure className="hero-demo__sms">
        <figcaption className="hero-demo__label">{s.start.demo.label}</figcaption>
        <div className="hero-demo__bubble" aria-label={s.start.smsLabel}>
          <p className="hero-demo__text">
            {parts.map((p, i) =>
              p.key === null ? (
                <span key={i}>{p.text}</span>
              ) : (
                <mark key={i} className={`hero-demo__key hero-demo__key--${KEY_TONES[p.key]}${segmentRank(parts, i) < read ? " is-read" : ""}`}>
                  {p.text}
                </mark>
              ),
            )}
          </p>
        </div>
      </figure>

      <div className={`hero-demo__path${path ? " is-drawn" : ""}`} aria-hidden="true">
        <svg viewBox="0 0 320 80" width="320" height="80" focusable="false">
          <g className="hero-demo__trail">
            <path d="M24 62 C 100 4, 220 4, 296 62" fill="none" stroke="var(--sky)" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 6" />
          </g>
          <circle cx="24" cy="62" r="5" fill="var(--sky)" />
          <circle cx="296" cy="62" r="5" fill="var(--sky)" />
        </svg>
        <span className="hero-demo__code hero-demo__code--from">DEL</span>
        <span className="hero-demo__code hero-demo__code--to">BOM</span>
        <Plane className="hero-demo__plane" size={20} strokeWidth={1.75} />
      </div>

      <div className={`hero-demo__pass${pass ? " is-up" : ""}`}>
        <Pass
          label={s.start.demo.endLabel.replace("{answer}", figure.text)}
          top={<PassTop flight={{ airline: f.airline, flight: f.flightNumber || HERO_FLIGHT, from: f.from, to: f.to, time: fmtTime(f.dep) }} status={statusText(decision, s, lang)} />}
        >
          <PassAmount view={view} amount={amount} />
        </Pass>
      </div>
    </div>
  );
}

/** The position of segment `i` among the key words, in reading order. */
function segmentRank(parts: { key: number | null }[], i: number): number {
  let n = 0;
  for (let k = 0; k < i; k++) if (parts[k]!.key !== null) n++;
  return n;
}
