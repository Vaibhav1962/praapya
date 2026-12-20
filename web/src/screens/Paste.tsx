import { useEffect, useRef, useState } from "react";
import { ImageUp } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { extractFields } from "../lib/extract";
import { formFromParsed } from "../lib/form";
import { heroMessage } from "../lib/heroSample";
import { useClaim } from "../state/claim";
import { useLang } from "../state/lang";
import { Button } from "../ui/Button";
import { LOW_CONFIDENCE, OcrError, lowConfidenceWords, readScreenshot } from "../lib/ocr";
import { OcrReview } from "../ui/OcrReview";

export function Paste() {
  const { s } = useLang();
  const navigate = useNavigate();
  const claim = useClaim();
  // "Try it with this message" on the home page opens this screen with the sample already in the box.
  const prefill = (useLocation().state as { prefill?: boolean } | null)?.prefill === true;
  const [message, setMessage] = useState(prefill ? heroMessage() : claim.message);
  const [reading, setReading] = useState(false);
  const [notFlight, setNotFlight] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  type Ocr = { kind: "idle" } | { kind: "reading"; progress: number } | { kind: "review"; text: string; low: string[] } | { kind: "error"; message: string };
  const [ocr, setOcr] = useState<Ocr>({ kind: "idle" });
  const empty = message.trim().length === 0;

  // The screenshot she chose, shown as a thumbnail while it is read and after.
  const [thumb, setThumb] = useState<string | null>(null);
  useEffect(() => () => void (thumb && URL.revokeObjectURL(thumb)), [thumb]);

  async function check(text: string = message, anyway = false) {
    setReading(true);
    setNotFlight(false);
    const parsed = await extractFields(text);
    setReading(false);
    // No flight found: say so and let her go on anyway, to fill the details in on the next screen.
    if (!parsed.looksLikeFlightMessage && !anyway) {
      setNotFlight(true);
      return false;
    }
    const { form, sources } = formFromParsed(parsed);
    claim.begin(text, parsed, form, sources);
    navigate("/check");
    return true;
  }

  // A screenshot is read on this device, shown for correction, and only then treated as a message.
  async function onFile(file: File | undefined) {
    if (!file) return;
    setNotFlight(false);
    setThumb(URL.createObjectURL(file));
    setOcr({ kind: "reading", progress: 0 });
    try {
      const result = await readScreenshot(file, (progress) => setOcr({ kind: "reading", progress }));
      setOcr({ kind: "review", text: result.text, low: lowConfidenceWords(result.words, LOW_CONFIDENCE) });
    } catch (e) {
      const kind = e instanceof OcrError ? e.kind : "failed";
      setOcr({ kind: "error", message: kind === "not_image" ? s.ocr.notImage : kind === "no_text" ? s.ocr.noText : s.ocr.failed });
      // Paste the text instead: the box is focused for her.
      window.setTimeout(() => box.current?.focus(), 0);
    }
  }

  return (
    <main className="paste-page">
      <div className="pp__in">
        <h1>{s.start.pasteHeading}</h1>
        <div className="pp__grid">
          <section className="pp__card" aria-labelledby="paste-title">
            <h2 id="paste-title" className="visually-hidden">
              {s.start.pasteTitle}
            </h2>
            {ocr.kind === "review" ? (
              <OcrReview
                text={ocr.text}
                low={ocr.low}
                onText={(t) => setOcr({ kind: "review", text: t, low: ocr.low })}
                onUse={async () => {
                  setMessage(ocr.text);
                  if (await check(ocr.text)) setOcr({ kind: "idle" });
                }}
                onAnother={() => fileInput.current?.click()}
              />
            ) : (
              <>
                <div className="pp__box">
                  <label htmlFor="message" className="visually-hidden">
                    {s.start.messageLabel}
                  </label>
                  <textarea
                    id="message"
                    ref={box}
                    className="field-text"
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      setNotFlight(false);
                    }}
                    placeholder={s.start.messagePlaceholder}
                    aria-describedby={notFlight ? "not-flight" : undefined}
                  />
                </div>
                <div className="pp__tools">
                  <Button type="button" variant="secondary" className="btn--auto" disabled={ocr.kind === "reading"} aria-describedby={ocr.kind === "reading" ? "ocr-reading" : undefined} onClick={() => fileInput.current?.click()}>
                    <ImageUp size={20} strokeWidth={1.75} aria-hidden="true" />
                    {s.ocr.upload}
                  </Button>
                  <button type="button" className="link-action" onClick={() => { setMessage(heroMessage()); setNotFlight(false); }}>
                    {s.start.useSample}
                  </button>
                </div>
                {notFlight && (
                  <div id="not-flight" className="pp__warn" role="alert">
                    <p className="note">{s.start.noFlight}</p>
                    <Button type="button" variant="secondary" className="btn--auto" onClick={() => check(message, true)}>
                      {s.start.continueAnyway}
                    </Button>
                  </div>
                )}
                <p className="small">{s.start.readOnDevice}</p>
                <Button type="button" className="btn--auto pp__go" disabled={empty || reading || ocr.kind === "reading"} aria-describedby={empty ? "why-go" : undefined} onClick={() => check()}>
                  {reading ? s.start.reading : s.start.check}
                </Button>
                {empty && (
                  <p id="why-go" className="small why">
                    {s.start.whyGo}
                  </p>
                )}
              </>
            )}
            {thumb && ocr.kind !== "review" && <img className="ocr-thumb" src={thumb} alt={s.ocr.thumbAlt} />}
            {ocr.kind === "reading" && (
              <div id="ocr-reading" className="ocr-progress" role="status">
                <p className="small">{s.ocr.reading}</p>
                <div className="ocr-progress__bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ocr.progress * 100)}>
                  <div className="ocr-progress__fill" style={{ width: `${Math.round(ocr.progress * 100)}%` }} />
                </div>
              </div>
            )}
            {ocr.kind === "error" && (
              <p className="error" role="alert">
                {ocr.message}
              </p>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              hidden
              data-testid="screenshot"
              onChange={(e) => {
                void onFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </section>
        </div>
      </div>
    </main>
  );
}
