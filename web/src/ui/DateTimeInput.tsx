import { fmtWhen } from "../lib/format";
import { useLang } from "../state/lang";
import { EditValue } from "./EditValue";

interface Props {
  id: string;
  value: string;
  onChange: (v: string) => void;
}

/** A date and time, written "Mon 21 Dec 2026, 06:40" with an Edit control; the raw field only appears while it is being edited. */
export function DateTimeInput({ id, value, onChange }: Props) {
  const { lang } = useLang();
  return (
    <EditValue id={id} display={value ? fmtWhen(value, lang) : ""}>
      <input id={id} type="datetime-local" className="row__input" value={value} onChange={(e) => onChange(e.target.value)} />
    </EditValue>
  );
}
