import { useEffect, useState } from "react";
import { LADDER_API } from "../lib/ladderApi";

const POLL_MS = 4000;

/**
 * One line from Praapya's own record of the claim: which step it is on and when the next is due. It is read when the
 * page opens, and again every few seconds only while the server says it is in demo timing (so a moving claim can be
 * watched). It never blocks the page and shows nothing without a server record. The demo badge shows whenever the
 * server reports demo timing.
 */
/** True when the server says its waits are the 10-second demo ones. */
export function useDemoTiming(): boolean {
  const [demo, setDemo] = useState(false);
  useEffect(() => {
    if (!LADDER_API) return;
    let live = true;
    void LADDER_API.demo().then((d) => live && setDemo(d));
    return () => {
      live = false;
    };
  }, []);
  return demo;
}

/**
 * When the server says the next step is due (an ISO time), read when the page opens and, in demo timing, every few seconds.
 * Nothing about it is shown as a line of its own: the steps on the tracker carry the due time and flip to "Ready now" themselves.
 */
export function useServerNextDue(claimId: string, demo: boolean): number | null {
  const [due, setDue] = useState<number | null>(null);
  useEffect(() => {
    if (!LADDER_API || !claimId) return;
    let live = true;
    const read = () =>
      void LADDER_API!.read(claimId).then((r) => {
        if (live && r) setDue(r.nextStepAt ? Date.parse(r.nextStepAt) : null);
      });
    read();
    const timer = demo ? window.setInterval(read, POLL_MS) : undefined;
    return () => {
      live = false;
      if (timer) window.clearInterval(timer);
    };
  }, [claimId, demo]);
  return due;
}
