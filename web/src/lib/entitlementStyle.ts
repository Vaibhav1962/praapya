// Every entitlement has its own colour and icon, and they follow it everywhere: result rows, the counter card, the reply
// reader, the replay. Colour always means something; nothing here is decoration.

import { BedDouble, Coffee, IndianRupee, RotateCcw, type LucideIcon } from "lucide-react";
import type { EntitlementKind } from "../../../rules";

export type Tone = "sky" | "marigold" | "leaf" | "lilac" | "coral";

export interface EntitlementStyle {
  tone: Tone;
  Icon: LucideIcon;
}

const STYLE: Record<EntitlementKind, EntitlementStyle> = {
  refund_or_alternate: { tone: "sky", Icon: RotateCcw },
  cash_compensation: { tone: "marigold", Icon: IndianRupee },
  meals: { tone: "leaf", Icon: Coffee },
  hotel: { tone: "leaf", Icon: BedDouble },
  airport_facilities: { tone: "leaf", Icon: Coffee },
};

export const styleOf = (kind: EntitlementKind): EntitlementStyle => STYLE[kind];
