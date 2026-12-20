import { useState } from "react";
import { fmtWhen } from "../lib/format";
import { useLang } from "../state/lang";

interface Props {
  id: string;
  value: string;
  onChange: (v: string) => void;
}

/**
 * A date and time. When there is a value it is written as "Mon 21 Dec 2026, 06:40" with an Edit control; the raw field
 * (day-month-year, in the browser's own format) only appears when the person edits it, or when there is no value yet.
 */
export function DateTimeInput({ id, value, onChange }: Props) {
  const { s, lang } = useLang();
  const [editing, setEditing] = useState(false);
  if (value && !editing) {
    return (
      <span className="when">
        <span className="when__text">{fmtWhen(value, lang)}</span>
        <button type="button" className="link-action" id={id} aria-label={`${s.confirm.edit}: ${fmtWhen(value, lang)}`} onClick={() => setEditing(true)}>
          {s.confirm.edit}
        </button>
      </span>
    );
  }
  return (
    <span className="when">
      <input id={id} type="datetime-local" className="row__input" value={value} onChange={(e) => onChange(e.target.value)} />
      {value && (
        <button type="button" className="link-action" onClick={() => setEditing(false)}>
          {s.confirm.done}
        </button>
      )}
    </span>
  );
}
