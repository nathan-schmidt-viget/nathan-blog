"use client";

import { useEffect, type JSX } from "react";
import {
  STORAGE_KEY,
  getPick,
  showTime,
  timeOfDay,
  timesOfDay,
} from "app/utils/time-of-day";

const byHour = Array.from({ length: 24 }, (_, hour) => timeOfDay(hour));

// Pages are prerendered, so only the browser knows the visitor's local time.
// Running inline, ahead of the page content, avoids a flash of the wrong sky.
const script = `(() => {
  let pick;
  try { pick = sessionStorage.getItem(${JSON.stringify(STORAGE_KEY)}); } catch {}
  document.documentElement.dataset.time =
    ${JSON.stringify(timesOfDay)}.includes(pick)
      ? pick
      : ${JSON.stringify(byHour)}[new Date().getHours()];
})()`;

/**
 * Keeps `data-time` on <html> in step with the visitor's clock, or with their
 * pick from TimePicker. The colors for each time are in theme.css, and the 3D
 * scene's are in landscape-scene.ts.
 */
export function TimeOfDay(): JSX.Element {
  useEffect(() => {
    const update = () =>
      showTime(getPick() ?? timeOfDay(new Date().getHours()));

    update();
    const timer = setInterval(update, 60_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
