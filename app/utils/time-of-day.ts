export const timesOfDay = ["sunrise", "day", "sunset", "night"] as const;

export type TimeOfDay = (typeof timesOfDay)[number];

/** Where a visitor's own pick is kept, until they close the tab */
export const STORAGE_KEY = "time-of-day";

/** Which look the landscape wears at a given hour (0-23) on the visitor's clock */
export function timeOfDay(hour: number): TimeOfDay {
  if (hour >= 5 && hour < 8) return "sunrise";
  if (hour >= 8 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "sunset";
  return "night";
}

/** The visitor's pick, if they've made one */
export function getPick(): TimeOfDay | undefined {
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    return timesOfDay.find((time) => time === saved);
  } catch {
    return undefined; // storage is blocked
  }
}

/** Shows a time of day for the rest of the visit, or follows the clock again */
export function setPick(pick: TimeOfDay | undefined): void {
  try {
    if (pick) sessionStorage.setItem(STORAGE_KEY, pick);
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage is blocked, so the pick lasts until the next clock check
  }
  showTime(pick ?? timeOfDay(new Date().getHours()));
}

export function showTime(time: TimeOfDay): void {
  const { dataset } = document.documentElement;
  if (dataset.time !== time) dataset.time = time;
}
