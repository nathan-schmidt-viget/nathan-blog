"use client";

import { useEffect } from "react";
import { timeOfDay } from "app/utils/time-of-day";

const byHour = Array.from({ length: 24 }, (_, hour) => timeOfDay(hour));

// Pages are prerendered, so only the browser knows the visitor's local time.
// Running inline, ahead of the page content, avoids a flash of the wrong sky.
const script = `document.documentElement.dataset.time=${JSON.stringify(
  byHour
)}[new Date().getHours()]`;

/**
 * Keeps `data-time` on <html> in step with the visitor's clock. The colors
 * for each time are in theme.css, and the 3D scene's are in landscape-scene.ts.
 */
export function TimeOfDay(): JSX.Element {
  useEffect(() => {
    let shown: string | undefined;

    const update = () => {
      const now = timeOfDay(new Date().getHours());
      if (now === shown) return;
      shown = now;
      document.documentElement.dataset.time = now;
    };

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
