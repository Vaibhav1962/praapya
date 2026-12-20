import { useEffect, useRef, useState, type CSSProperties } from "react";

import type { BoardLine } from "../lib/boardLines";
import { isWordUnit, phrases, units, widest } from "../lib/flap";

interface Props {
  lines: BoardLine[];
  /** Kept so callers need not change: every board is the same, dark ink with yellow letters. */
  variant?: "dark" | "light";
  size?: "hero" | "card" | "compact";
  /** The board's heading, top left ("Departures"), and a small text top right (a date). */
  heading?: string;
  corner?: string;
  /** When this changes after the first render, the tiles flip. Pass something only a tap changes. */
  flipKey?: string | number;
  /** The words a screen reader gets. Defaults to the lines read in order. */
  label?: string;
  className?: string;
  /** Wait this long before the tiles flip, so a list of boards can flip one after another. */
  flipDelayMs?: number;
}

/**
 * A departures board: one tile per character. A word is never split across lines; a line breaks only between phrases (a phrase is the text between " · "), and a phrase too long for the line breaks between its words. A Devanagari word is one tile, so its conjuncts stay joined (lib/flap.ts, units).
 * The board is one image with an aria-label that holds the same words as plain text; the tiles inside it are decoration (aria-hidden). A flip happens only
 * when a tap changes `flipKey`, never when the page loads, and not at all when the person has asked for less motion.
 */
export function Board({ lines, size = "card", heading, corner, flipKey, label, className, flipDelayMs }: Props) {
  const [flips, setFlips] = useState(0);
  const prev = useRef(flipKey);
  useEffect(() => {
    if (prev.current !== flipKey) {
      prev.current = flipKey;
      setFlips((n) => n + 1);
    }
  }, [flipKey]);

  const norm = lines.map((l) => (typeof l === "string" ? { text: l, dim: false, tone: undefined } : { text: l.text, dim: Boolean(l.dim), tone: l.tone }));
  const spoken = label ?? norm.map((l) => l.text).join(". ");
  let index = 0;

  return (
    <div
      role="img" aria-label={spoken}
      className={`board board--${size}${flips > 0 ? " board--flipped" : ""}${className ? ` ${className}` : ""}`}
      style={flipDelayMs ? ({ ["--flip-delay" as string]: `${flipDelayMs}ms` } as CSSProperties) : undefined}
    >
      {(heading || corner) && (
        <div className="board__head" aria-hidden="true">
          <span>{heading}</span>
          <span>{corner}</span>
        </div>
      )}
      <div className="board__rows" aria-hidden="true" style={{ ["--units" as string]: widest(norm.map((l) => l.text)) } as CSSProperties}>
        {norm.map((l, li) => (
          <div key={li} className={`board__row${l.dim ? " board__row--dim" : ""}${l.tone === "cancelled" ? " board__row--cancelled" : ""}`}>
            {phrases(l.text).map((phrase, pi) => (
              <span key={pi} className="board__phrase">
                {phrase
                  .toLocaleUpperCase("en")
                  .split(/\s+/)
                  .filter(Boolean)
                  .map((word, wi) => (
                    <span key={wi} className="board__word">
                      {units(word).map((g, gi) => {
                        const i = index++;
                        return (
                          <span key={`${flips}-${gi}`} className={`board__tile${isWordUnit(g) ? " board__tile--word" : ""}`} style={{ ["--i" as string]: i }}>
                            {g}
                          </span>
                        );
                      })}
                    </span>
                  ))}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
