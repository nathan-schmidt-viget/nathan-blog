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
 * and use "/explorations/my-thing" as the url. For a standalone HTML file,
 * use public/explorations/my-thing.html and "/explorations/my-thing.html".
 */
export const explorations: Exploration[] = [
  {
    title: "Earth",
    summary:
      "A three.js globe with the sun rising behind it, live wind and temperature from Open-Meteo, and locations you can plot.",
    date: "2026-12-17",
    url: "/explorations/earth",
  },
  {
    title: "Motion Exploration",
    summary:
      "Motion demos built twice: Claude on its own vs. Claude with Rive and Spline.",
    date: "2026-12-15",
    url: "https://claude-motion-exploration.vercel.app/",
	},
	  {
    title: "Interactive Particles",
    summary:
      "A three.js demo that rebuilds images out of thousands of drifting particles. Morph between shapes or drop in your own PNG.",
    date: "2025-12-16",
    url: "/explorations/interactive-particles.html",
	},
	{
			title : "Homebrew APV Calculator",
			summary : "A fun homebrew calculator that works out alcohol by volume from your gravity readings, then uses AI to name your beer, wine, cider, or mead.",
			date : "2026-01-15",
			url : "https://apv-calculator.vercel.app/",
	},
];
