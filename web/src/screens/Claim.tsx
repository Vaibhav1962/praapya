import { useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { defaultRules } from "../../../rules";
import { copyText } from "../lib/clipboard";
import { airlineEntry } from "../lib/directory";
import { fill } from "../lib/format";
import { evaluate } from "../lib/form";
import { markSent, nowLocal } from "../lib/ladder";
import { LADDER_API } from "../lib/ladderApi";
import { chooseLetter, letterSubject, mailtoHref, type LetterInput } from "../lib/letter";
import { useClaim } from "../state/claim";
import { useEvaluation } from "../state/evaluation";
import { useLang } from "../state/lang";
import { Button } from "../ui/Button";
import { FieldRow } from "../ui/FieldRow";
import { GmailOpen } from "../ui/GmailOpen";
import { LetterView } from "../ui/LetterView";

/** A mailto link breaks in some apps past about 2,000 characters. (The Gmail link has its own, measured limit: lib/gmail.ts.) */
const SAFE_LINK_LENGTH = 1900;

export function Claim() {
  const { s } = useLang();
  const navigate = useNavigate();
  const { form, parsed, name, setName, setLadder, setServerClaimId, clearDraft, sample } = useClaim();
  const { facts, decision } = useEvaluation();
  const [copied, setCopied] = useState(false);
  // The booking reference lives in this component's state only: not in the claim, not on the device, not sent anywhere.
  const [pnr, setPnr] = useState("");

  const input = useMemo<LetterInput | null>(
    () => (decision.status === "ok" ? { outcome: decision, facts, rules: defaultRules, airline: form.airline, from: form.from.trim(), to: form.to.trim(), name, pnr } : null),
    [decision, facts, form.airline, form.from, form.to, name, pnr],
  );
  const chosen = useMemo(() => (input ? chooseLetter(input) : null), [input]);

  if (!parsed) return <Navigate to="/paste" replace />;
  if (sample) return <Navigate to="/result" replace />;
  if (!input || !chosen) return <Navigate to="/check" replace />;

  const entry = airlineEntry(form.airline);
  const care = entry?.customer_care;
  const isPortal = care?.kind === "portal";
  const address = care?.kind === "email" ? (care.email ?? null) : null;
  const portalHref = care?.kind === "portal" ? (care.portal_url ?? care.page_url ?? null) : null;
  const href = mailtoHref(address, letterSubject(input), chosen.text);
  const nameMissing = name.trim().length === 0;
  const canSend = chosen.check.ok && !nameMissing;
  const c = s.claim;
  // Every button that is off says why, beside the button: the name, or a letter that did not pass the checks.
  const offLetter = !chosen.check.ok ? c.blocked : null;
  const whyGmail = nameMissing ? c.why.gmail : offLetter;
  const whySent = nameMissing ? (isPortal ? c.why.filed : c.why.sent) : offLetter;
  const whyPortal = nameMissing ? c.why.portal : offLetter ?? (!portalHref ? c.why.noPortal : null);

  const recorded = () => {
    setLadder((l) => markSent(l, "customer_care", nowLocal()));
    // The claim is sent: the pasted message and what was read from it are not needed any more. The facts stay, because the
    // next letters are built from them.
    clearDraft();
    // She says she sent it. If the server record is set up, make it and start its ladder: the airline's code and the rung, nothing she wrote.
    if (LADDER_API && !sample) void LADDER_API.start(form.airline, "customer_care").then((id) => id && setServerClaimId(id));
    navigate("/follow-up");
  };

  const addressNote = entry ? undefined : fill(c.unverifiedAirline, { airline: form.airline });

  const copyBtn = (
    <Button
      type="button"
      variant="secondary"
      onClick={() => {
        copyText(chosen.text).then(
          () => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
          },
          () => undefined,
        );
      }}
    >
      {c.copy}
    </Button>
  );

  return (
    <main className="sheet letterpage">
      <h1>{fill(c.title, { airline: form.airline })}</h1>

      <section className="letterpage__fields" aria-label={fill(c.title, { airline: form.airline })}>
        <FieldRow label={c.to} note={addressNote} stack>
          <span className="letterpage__to">{isPortal ? fill(c.toPortal, { airline: form.airline }) : fill(c.toValue, { airline: form.airline })}</span>
        </FieldRow>
        <FieldRow label={c.pnrLabel} htmlFor="f-pnr" note={c.pnrNote} stack>
          <input id="f-pnr" className="row__input" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={8} value={pnr} onChange={(e) => setPnr(e.target.value)} placeholder={c.pnrPlaceholder} />
        </FieldRow>
        <FieldRow label={c.nameLabel} htmlFor="f-name" needs={nameMissing ? c.nameNeeded : undefined} stack>
          <input id="f-name" className="row__input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder={c.namePlaceholder} />
        </FieldRow>
      </section>

      <section aria-labelledby="letter-title" className="letterpage__letter">
        <h2 id="letter-title" className="visually-hidden">
          {c.letterTitle}
        </h2>
        <LetterView text={chosen.text} check={chosen.check} usedStandard={chosen.usedStandard} />
      </section>

      <div className="letterpage__actions">
        <div className="actions">
          {isPortal ? (
            <>
              <Button type="button" disabled={!canSend || !portalHref} aria-describedby={whyPortal ? "why-portal" : undefined} onClick={() => portalHref && window.open(portalHref, "_blank", "noopener,noreferrer")}>
                {fill(c.openPortal, { airline: form.airline })}
              </Button>
              {copyBtn}
              {whyPortal && (
                <p id="why-portal" className="small why">
                  {whyPortal}
                </p>
              )}
              <p className="small">{c.portalNote}</p>
              {care?.kind === "portal" && !care.portal_url && <p className="small">{fill(c.portalFallback, { airline: form.airline })}</p>}
            </>
          ) : (
            <GmailOpen airline={form.airline} stage="customer_care" subject={letterSubject(input)} body={chosen.text} disabled={!canSend} why={whyGmail ?? undefined} showAddress={false}>
              {copyBtn}
            </GmailOpen>
          )}
        </div>
        <div className="actions">
          <Button type="button" variant="secondary" disabled={!canSend} aria-describedby={whySent ? "why-sent" : undefined} onClick={recorded}>
            {isPortal ? s.follow.iFiled : s.follow.iSent}
          </Button>
          {whySent && (
            <p id="why-sent" className="small why">
              {whySent}
            </p>
          )}
        </div>
      </div>
      {copied && (
        <div className="toast" role="status">
          {c.copied}
        </div>
      )}
    </main>
  );
}
