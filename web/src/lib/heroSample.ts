// The sample message on the home page and behind "Use the sample message" on the paste page. It is invented for
// testing, says so wherever it is shown, and goes through the same parser and engine as any pasted message.

import { deviceToday } from "./extract";
import { dated, tomorrow } from "./samples";
import { runMessage, type PipelineResult } from "./pipeline";
import type { Today } from "./parseMessage";

export const HERO_FLIGHT = "6E 2417";
export const HERO_ROUTE = "DEL–BOM";
export const HERO_TIME = "06:40";
export const HERO_REASON = "operational reasons";

const TEMPLATE = `IndiGo: Flight ${HERO_FLIGHT} ${HERO_ROUTE} on {date}, scheduled ${HERO_TIME}, is cancelled due to ${HERO_REASON}. Please visit goindigo.in to rebook or request a refund.`;

/** The sample message, dated the day after `today` so it never shows a flight in the past. */
export function heroMessage(today: Today = deviceToday()): string {
  return dated(TEMPLATE, tomorrow(today));
}

/** The words the demo underlines as they are read, in the order they appear in the message. */
export const HERO_KEYS = [HERO_FLIGHT, HERO_ROUTE, HERO_TIME, "cancelled", HERO_REASON];

/** The sample run through the real pipeline: the answer the board flips to. */
export function heroRun(today: Today = deviceToday()): PipelineResult & { message: string } {
  const day = tomorrow(today);
  const pad = (n: number) => String(n).padStart(2, "0");
  const iso = `${day.y}-${pad(day.m)}-${pad(day.d)}`;
  const message = heroMessage(today);
  const result = runMessage(message, today, { arrival: `${iso}T08:50`, told: `${iso}T02:40`, contact: "yes" });
  return { ...result, message };
}
