import type { ParsedMessage, Span } from "../lib/parseMessage";

type Tone = "coral" | "sky" | "ink" | "lilac";

/**
 * The pasted message, with each value the parser read underlined where it came from, in the colour of what it is: what
 * happened in coral, the flight and route in sky, dates and times in ink, the reason in lilac.
 */
export function MessageWithSources({ text, parsed }: { text: string; parsed: ParsedMessage }) {
  const spans: (Span & { tone: Tone })[] = [];
  const add = (f: { span: Span } | undefined, tone: Tone) => f && spans.push({ ...f.span, tone });
  add(parsed.event, "coral");
  add(parsed.flightNumber, "sky");
  add(parsed.from, "sky");
  add(parsed.to, "sky");
  add(parsed.date, "ink");
  add(parsed.time, "ink");
  add(parsed.newTime, "ink");
  add(parsed.told, "ink");
  add(parsed.arrival, "ink");
  add(parsed.delayMinutes, "ink");
  add(parsed.reason, "lilac");
  spans.sort((a, b) => a.start - b.start);

  const parts: { text: string; tone: Tone | null }[] = [];
  let at = 0;
  for (const sp of spans) {
    if (sp.start < at) continue; // overlapping reads: underline the first
    if (sp.start > at) parts.push({ text: text.slice(at, sp.start), tone: null });
    parts.push({ text: text.slice(sp.start, sp.end), tone: sp.tone });
    at = sp.end;
  }
  if (at < text.length) parts.push({ text: text.slice(at), tone: null });

  return (
    <blockquote className="message">
      {parts.map((p, i) => (p.tone ? <span key={i} className={`src src--${p.tone}`}>{p.text}</span> : <span key={i}>{p.text}</span>))}
    </blockquote>
  );
}
