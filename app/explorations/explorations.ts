export type Exploration = {
  title: string;
  summary: string;
  /** YYYY-MM-DD, newest is listed first */
  date: string;
  /** Full URL (CodePen, Claude artifact, etc.) or a path on this site */
  url: string;
};

/**
 * To add an exploration, add an entry here.
 *
 * To host one on this site, create app/explorations/my-thing/page.tsx
 * and use "/explorations/my-thing" as the url.
 */
export const explorations: Exploration[] = [
  {
    title: "Motion Exploration",
    summary:
      "Motion demos built twice: Claude on its own vs. Claude with Rive and Spline.",
    date: "2026-12-15",
    url: "https://claude-motion-exploration.vercel.app/",
  },
];
