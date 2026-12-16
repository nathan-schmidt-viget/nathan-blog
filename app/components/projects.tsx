import type { JSX } from "react";
import { Board } from "./board";
import { projectLogos } from "../projects/images";
import { getProjects } from "../utils/utils";

export function Projects(): JSX.Element {
  let allProjects = getProjects();

  return (
    <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
      {allProjects
        .sort((a, b) => {
          if (
            new Date(a.metadata.publishedAt) > new Date(b.metadata.publishedAt)
          ) {
            return -1;
          }
          return 1;
        })
        .map((post) => (
          <Board
            key={post.slug}
            href={`/projects/${post.slug}`}
            title={post.metadata.title}
            tag={post.metadata.award}
            logo={projectLogos[post.slug]}
          >
            {post.metadata.summary}
          </Board>
        ))}
    </div>
  );
}
