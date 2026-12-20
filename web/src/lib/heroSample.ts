// The sample message on the home page and behind "Use the sample message" on the paste page. It is invented for
// testing, says so wherever it is shown, and goes through the same parser and engine as any pasted message.

import { deviceToday } from "./extract";
import { tomorrow } from "./samples";
import { runMessage, type PipelineResult } from "./pipeline";
import type { Today } from "./parseMessage";

export const HERO_FLIGHT = "6E 2417";
export const HERO_ROUTE = "DEL–BOM";
export const HERO_TIME = "06:40";
export const HERO_REASON = "operational reasons";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (d: Today) => `${d.d} ${MONTHS[d.m - 1]} ${d.y}`;

/** The full demo message: it carries the departure, the arrival and the time it was sent, so only the contact question is left to ask. */
export function heroMessage(today: Today = deviceToday()): string {
  const fly = day(tomorrow(today));
  return [
    `Subject: IndiGo flight ${HERO_FLIGHT} DEL-BOM cancelled`,
    "Dear Passenger,",
    `Your IndiGo flight ${HERO_FLIGHT} from Delhi (DEL) to Mumbai (BOM) has been cancelled due to ${HERO_REASON}.`,
    `Departure: ${fly}, 06:40 AM`,
    `Arrival: ${fly}, 08:55 AM`,
    "Route: DEL to BOM",
    "PNR: XK7M2Q",
    "You can rebook or request a refund at goindigo.in/manage.",
    "Team IndiGo",
    `Sent on ${day(today)}, 09:15 AM`,
  ].join("\n");
}

/** The words the demo underlines as they are read, in the order they appear in the message. */
export const HERO_KEYS = [HERO_FLIGHT, "DEL", "BOM", "cancelled", HERO_REASON, HERO_TIME];

/** The sample run through the real pipeline: the answer the board flips to. */
export function heroRun(today: Today = deviceToday()): PipelineResult & { message: string } {
  const pad = (n: number) => String(n).padStart(2, "0");
  const d = tomorrow(today);
  const iso = `${d.y}-${pad(d.m)}-${pad(d.d)}`;
  const message = heroMessage(today);
  // The message names the arrival and when it was sent; the one thing it cannot say is whether she gave the airline a contact.
  const result = runMessage(message, today, { arrival: `${iso}T08:55`, contact: "yes" });
  return { ...result, message };
}
