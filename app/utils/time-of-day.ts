export type TimeOfDay = "sunrise" | "day" | "sunset" | "night";

/** Which look the landscape wears at a given hour (0-23) on the visitor's clock */
export function timeOfDay(hour: number): TimeOfDay {
  if (hour >= 5 && hour < 8) return "sunrise";
  if (hour >= 8 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "sunset";
  return "night";
}
