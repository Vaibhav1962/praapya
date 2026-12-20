import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import type { EventType } from "../../../rules";
import { defaultRules } from "../../../rules";
import { statusText } from "../lib/departures";
import { passFigure } from "../lib/passFigure";
import { prefersReducedMotion } from "../lib/flap";
import { describeOutcome } from "../lib/describe";
import { fill, fmtRupees, fmtTime } from "../lib/format";
import { evaluate, problems, timesProblem, type Form, type FormKey } from "../lib/form";
import { useClaim } from "../state/claim";
import { useEvaluation } from "../state/evaluation";
import { useLang } from "../state/lang";
import { Pass, PassAmount, PassTop } from "../ui/Pass";
import { EditValue } from "../ui/EditValue";
import { Button } from "../ui/Button";
import { Choice } from "../ui/Choice";
import { DateTimeInput } from "../ui/DateTimeInput";
import { FieldRow } from "../ui/FieldRow";
import { MessageWithSources } from "../ui/MessageWithSources";
import { ScopeNotice } from "../ui/ScopeNotice";
import { scopeOf } from "../lib/scope";

type YesNo = "yes" | "no";
type YesNoUnsure = "yes" | "no" | "unsure";

export function Confirm() {
  const { s, lang } = useLang();
  const c = s.confirm;
  const navigate = useNavigate();
  const location = useLocation();
  const { form, sources, parsed, message, setField } = useClaim();
  // "Enter your fare" on another screen lands here with the fare box focused.
  const focusFare = (location.state as { focus?: string } | null)?.focus === "fare";
  useEffect(() => {
    if (focusFare) document.getElementById("f-fare")?.click();
  }, [focusFare]);
  const { decision } = useEvaluation();
  const scope = scopeOf(form);
  const probs = useMemo(() => problems(decision, form), [decision, form]);

  // The live answer: the same view the result screen builds, from the same engine, as the fields change.
  const live = decision.status === "ok" ? describeOutcome(decision, lang, s, defaultRules) : null;
  const figure = live && decision.status === "ok" ? passFigure(live, decision, s) : null;
  // When the answer first appears the figure counts up from zero (instantly with reduced motion).
  const counted = useCountUp(figure?.inr ?? null);

  if (!parsed) return <Navigate to="/paste" replace />;

  const text = (key: FormKey) => (e: { target: { value: string } }) => setField(key, e.target.value as never);
  // A departure left empty because two dates or times could be it says so ("check this"), not only "we couldn't find it".
  const checkHint = (key: FormKey) => (key === "dep" && !form.dep ? (parsed.ambiguous?.includes("date") ? c.hints.checkDate : parsed.ambiguous?.includes("time") ? c.hints.checkTime : undefined) : undefined);
  const needs = (key: FormKey) => (probs.missing.has(key) ? (checkHint(key) ?? (c.hints as Record<string, string>)[key]) : undefined);
  const timesIssue = timesProblem(form);
  const error = (key: FormKey) => {
    if (!probs.invalid.has(key)) return undefined;
    const known = c.invalid as Record<string, string>;
    return known[key] ?? c.invalid.other;
  };
  const row = (key: FormKey) => ({ tag: sources[key], needs: needs(key), error: error(key) });

  const event = form.event;

  // What is still needed before there is an answer, in the words of the fields, so the panel is never an empty box.
  const askFor: Partial<Record<FormKey, string>> = { event: c.event, airline: c.airlineLabel, flightNumber: c.flightNumberLabel, from: c.fromLabel, to: c.toLabel, dep: c.dep, arr: c.arr, told: c.told, reason: c.reason, contact: c.contact, delayed: c.delayed, checkedIn: c.checkedIn, domestic: c.domestic, alt: c.alt, altAt: c.altAt, oversold: c.oversold };
  const todo = scope.inScope && decision.status === "rejected" ? [...new Set([...probs.missing].map((k) => askFor[k] ?? c.event))] : [];

  // One tap when the event is unclear: not found at all, or read from a word that can mean something else ("late").
  const eventKinds: EventType[] = ["cancellation", "delay", "denied_boarding"];
  const unsure = sources.event !== "entered" && (!form.event ? parsed.looksLikeFlightMessage : parsed.eventLow === true);
  const readWord = parsed.event && message ? message.slice(parsed.event.span.start, parsed.event.span.end) : "";
  const yesNo: { value: YesNo; label: string }[] = [
    { value: "yes", label: c.yes },
    { value: "no", label: c.no },
  ];

  return (
    <main className="sheet">
      <h1>{c.title}</h1>

      <div className="confirm">
      <div className="confirm__main">
      {message && (
        <section aria-labelledby="your-message" className="message-box">
          <p id="your-message" className="small message-box__label">
            {c.yourMessage}
          </p>
          <MessageWithSources text={message} parsed={parsed} />
          <p className="confirm__legend">
            <span className="src">{c.legendTerm}</span> {c.legendRest}
          </p>
        </section>
      )}

      {unsure && (
        <section className="suggest" aria-labelledby="suggest-title">
          <p id="suggest-title" className="suggest__text">
            {form.event ? fill(c.suggest.low, { word: readWord, event: c.events[form.event as EventType] }) : c.suggest.missing}
          </p>
          <div className="suggest__buttons">
            {(form.event ? [form.event as EventType, ...eventKinds.filter((k) => k !== form.event)] : eventKinds).map((k, i) => (
              <button key={k} type="button" className="btn btn--secondary btn--small btn--auto" onClick={() => setField("event", k)}>
                {form.event ? fill(i === 0 ? c.suggest.yes : c.suggest.other, { event: c.events[k] }) : c.events[k]}
              </button>
            ))}
          </div>
        </section>
      )}

      {timesIssue && (
        <section className="suggest" role="alert" aria-labelledby="times-title">
          <p id="times-title" className="suggest__text">
            <strong>{c.timesNotice.title}.</strong> {c.timesNotice.toldAfter} {c.timesNotice.none}
          </p>
        </section>
      )}

      <section aria-label={c.title} className="rows">
        <FieldRow label={c.event} htmlFor="f-event" {...row("event")}>
          <EditValue id="f-event" display={form.event ? c.events[form.event as EventType] : ""}>
            <select id="f-event" className="row__input" value={form.event} onChange={text("event")}>
              <option value="">{c.add}</option>
              {(["cancellation", "delay", "denied_boarding"] as EventType[]).map((e) => (
                <option key={e} value={e}>
                  {c.events[e]}
                </option>
              ))}
            </select>
          </EditValue>
        </FieldRow>

        <FieldRow label={c.flight} htmlFor="f-airline" {...row("flightNumber")} needs={needs("airline") ?? needs("flightNumber")}>
          <EditValue id="f-airline" display={[form.airline, form.flightNumber].filter(Boolean).join(" ")}>
            <input id="f-airline" className="row__input row__input--short" aria-label={c.airlineLabel} value={form.airline} onChange={text("airline")} placeholder={c.airlineLabel} />
            <input id="f-number" className="row__input row__input--short" aria-label={c.flightNumberLabel} value={form.flightNumber} onChange={text("flightNumber")} placeholder={c.flightNumberLabel} />
          </EditValue>
        </FieldRow>

        <FieldRow label={c.route} htmlFor="f-from" tag={sources.from}>
          <EditValue id="f-from" display={form.from && form.to ? `${form.from} – ${form.to}` : form.from || form.to}>
            <input id="f-from" className="row__input row__input--short" aria-label={c.fromLabel} value={form.from} onChange={text("from")} placeholder={c.fromLabel} />
            <input id="f-to" className="row__input row__input--short" aria-label={c.toLabel} value={form.to} onChange={text("to")} placeholder={c.toLabel} />
          </EditValue>
        </FieldRow>

        <FieldRow label={c.dep} htmlFor="f-dep" {...row("dep")}>
          <DateTimeInput id="f-dep" value={form.dep} onChange={(v) => setField("dep", v)} />
        </FieldRow>

        <FieldRow label={c.arr} htmlFor="f-arr" {...row("arr")}>
          <DateTimeInput id="f-arr" value={form.arr} onChange={(v) => setField("arr", v)} />
        </FieldRow>

        {event === "cancellation" && (
          <>
            <FieldRow label={c.told} htmlFor="f-told" {...row("told")}>
              <DateTimeInput id="f-told" value={form.told} onChange={(v) => setField("told", v)} />
            </FieldRow>
            <FieldRow label={c.reason} htmlFor="f-reason" tag={sources.reason}>
              <EditValue id="f-reason" display={form.reason}>
                <input id="f-reason" className="row__input row__input--text" value={form.reason} onChange={text("reason")} placeholder={c.reasonPlaceholder} />
              </EditValue>
            </FieldRow>
            <FieldRow label={c.contact} labelId="l-contact" stack tag={sources.contact} error={error("contact")}>
              <Choice<YesNo> labelId="l-contact" value={form.contact} options={yesNo} onChange={(v) => setField("contact", v)} />
            </FieldRow>
          </>
        )}

        {event === "delay" && (
          <>
            <FieldRow label={c.delayed} htmlFor="f-delayed" {...row("delayed")}>
              <DateTimeInput id="f-delayed" value={form.delayed} onChange={(v) => setField("delayed", v)} />
            </FieldRow>
            <FieldRow label={c.reason} htmlFor="f-reason" tag={sources.reason}>
              <EditValue id="f-reason" display={form.reason}>
                <input id="f-reason" className="row__input row__input--text" value={form.reason} onChange={text("reason")} placeholder={c.reasonPlaceholder} />
              </EditValue>
            </FieldRow>
            <FieldRow label={c.checkedIn} labelId="l-checked" stack tag={sources.checkedIn} note={c.hints.checkedIn}>
              <Choice<YesNo> labelId="l-checked" value={form.checkedIn} options={yesNo} onChange={(v) => setField("checkedIn", v)} />
            </FieldRow>
            <FieldRow label={c.domestic} labelId="l-domestic" stack tag={sources.domestic} needs={needs("domestic")} note={c.hints.domestic}>
              <Choice<YesNo> labelId="l-domestic" value={form.domestic} options={yesNo} onChange={(v) => setField("domestic", v)} />
            </FieldRow>
          </>
        )}

        {event === "denied_boarding" && (
          <>
            <FieldRow
              label={c.alt}
              labelId="l-alt"
              stack
              tag={sources.alt}
              needs={needs("alt")}
              note={c.hints.alt}
            >
              <Choice<"none" | "taken">
                labelId="l-alt"
                value={form.alt}
                options={[
                  { value: "none", label: c.altOptions.none },
                  { value: "taken", label: c.altOptions.taken },
                ]}
                onChange={(v) => setField("alt", v as Form["alt"])}
              />
            </FieldRow>
            {form.alt === "taken" && (
              <FieldRow label={c.altAt} htmlFor="f-altat" {...row("altAt")}>
                <DateTimeInput id="f-altat" value={form.altAt} onChange={(v) => setField("altAt", v)} />
              </FieldRow>
            )}
            <FieldRow label={c.oversold} labelId="l-over" stack tag={sources.oversold} note={c.hints.oversold}>
              <Choice<YesNoUnsure>
                labelId="l-over"
                value={form.oversold}
                options={[...yesNo, { value: "unsure", label: c.unsure }]}
                onChange={(v) => setField("oversold", v)}
              />
            </FieldRow>
          </>
        )}

        <FieldRow label={c.fare} htmlFor="f-fare" tag={sources.fare} note={c.hints.fare} error={error("fare")}>
          <EditValue id="f-fare" display={form.fare ? `₹${form.fare}` : ""}>
            <input id="f-fare" inputMode="numeric" className="row__input" value={form.fare} onChange={text("fare")} placeholder={c.farePlaceholder} />
          </EditValue>
        </FieldRow>
      </section>

      </div>

      <aside className="confirm__side" aria-labelledby="live-title">
        <h2 id="live-title" className={scope.inScope ? "confirm__live-title" : "visually-hidden"}>
          {c.liveTitle}
        </h2>
        {!scope.inScope ? (
          <ScopeNotice scope={scope} from={form.from} to={form.to} airline={form.airline} />
        ) : (
          <Pass
            className="pass--mini"
            top={
              <PassTop
                level={3}
                flight={{ airline: form.airline, flight: form.flightNumber.trim() || form.airline.trim(), from: form.from, to: form.to, time: fmtTime(form.dep) }}
                status={live && decision.status === "ok" ? statusText(decision, s, lang) : form.event ? c.events[form.event as EventType] : ""}
              />
            }
          >
            {live && figure ? (
              <PassAmount view={live} amount={counted !== null && figure.template ? fill(figure.template, { amount: fmtRupees(counted) }) : figure.text} />
            ) : todo.length > 0 ? (
              <div className="confirm__waiting">
                <p className="confirm__left">{todo.length === 1 ? c.left.one : fill(c.left.many, { n: todo.length })}</p>
                <ul>
                  {todo.map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="confirm__waiting">{c.liveWaiting}</p>
            )}
            {live?.passCap && (
              <button type="button" className="link-action confirm__fare" onClick={() => document.getElementById("f-fare")?.click()}>
                {s.result.enterFare}
              </button>
            )}
          </Pass>
        )}
        <Button type="button" disabled={decision.status !== "ok" && scope.inScope} aria-describedby={decision.status !== "ok" && scope.inScope ? "submit-note" : undefined} onClick={() => navigate("/result")}>
          {scope.inScope ? c.submit : s.scope.seeNotice}
        </Button>
        {decision.status !== "ok" && scope.inScope && <p id="submit-note" className="small submit-note">{c.missingCount}</p>}
      </aside>
      </div>
      <p className="small">{s.disclaimer}</p>
    </main>
  );
}

/** Counts a figure up from zero when it first appears or changes. `null` while there is no figure. */
function useCountUp(target: number | null, ms = 700): number | null {
  const [value, setValue] = useState<number | null>(target);
  const done = useRef<number | null>(null);
  useEffect(() => {
    if (target === null) {
      done.current = null;
      setValue(null);
      return;
    }
    if (done.current === target) return;
    done.current = target;
    if (prefersReducedMotion()) {
      setValue(target);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / ms);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return value;
}
