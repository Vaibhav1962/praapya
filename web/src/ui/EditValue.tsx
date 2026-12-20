import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLang } from "../state/lang";

interface Props {
  /** The id the row's label points at: the Edit button, or the Add chip, or the field itself while it is being edited. */
  id: string;
  /** The value written out ("Mon 21 Dec 2026, 06:40"). Empty means there is nothing yet. */
  display: string;
  /** The fields, shown only while editing. The first one carries `id`. */
  children: ReactNode;
  /** Start in the editing state. */
  startEditing?: boolean;
}

/**
 * One pattern for every fact on the Confirm screen: the value written out with an Edit control; an empty value is a marigold
 * "Add" chip in the value slot. The raw field appears only while it is being edited, so a date is never shown two ways.
 */
export function EditValue({ id, display, children, startEditing = false }: Props) {
  const { s } = useLang();
  const [editing, setEditing] = useState(startEditing);
  const box = useRef<HTMLSpanElement>(null);
  const asked = useRef(false);
  // Choosing Edit or Add puts the cursor in the field; coming back to the value puts it back on Edit.
  useEffect(() => {
    if (!asked.current) return;
    if (editing) box.current?.querySelector<HTMLElement>("input, select")?.focus();
    else document.getElementById(id)?.focus();
  }, [editing, id]);
  const toggle = (on: boolean) => {
    asked.current = true;
    setEditing(on);
  };
  if (editing) {
    return (
      <span className="when when--editing" ref={box}>
        {children}
        <button type="button" className="link-action" onClick={() => toggle(false)}>
          {s.confirm.done}
        </button>
      </span>
    );
  }
  if (!display) {
    return (
      <button type="button" id={id} className="chip chip--marigold chip--button" onClick={() => toggle(true)}>
        {s.confirm.add}
      </button>
    );
  }
  return (
    <span className="when">
      <span className="when__text">{display}</span>
      <button type="button" className="link-action" id={id} aria-label={`${s.confirm.edit}: ${display}`} onClick={() => toggle(true)}>
        {s.confirm.edit}
      </button>
    </span>
  );
}
