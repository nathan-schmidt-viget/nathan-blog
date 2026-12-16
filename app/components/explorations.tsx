import type { JSX } from "react";
import { Board } from "./board";
import { explorations } from "../explorations/explorations";

const sources: Record<string, string> = {
  "codepen.io": "CodePen",
  "claude.ai": "Claude",
  "vercel.app": "Vercel",
};

function getSource(url: string): string {
  const host = new URL(url).hostname.replace(/^www\./, "");
  const domain = Object.keys(sources).find(
    (source) => host === source || host.endsWith(`.${source}`)
  );
  return domain ? sources[domain] : host;
}

export function Explorations(): JSX.Element {
  return (
    <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
      {[...explorations]
        .sort((a, b) => b.date.localeCompare(a.date))
        .map(({ title, summary, url }) => {
          const isExternal = !url.startsWith("/");

          return (
            <Board
              key={url}
              href={url}
              title={title}
              external={isExternal}
              tag={
                isExternal && (
                  <>
                    {getSource(url)} <span aria-hidden='true'>↗</span>
                  </>
                )
              }
            >
              {summary}
            </Board>
          );
        })}
    </div>
  );
}
