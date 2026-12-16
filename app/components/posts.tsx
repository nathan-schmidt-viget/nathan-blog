import type { JSX } from "react";
import Link from "next/link";
import { getBlogPosts } from "app/utils/utils";
import { TreeRings } from "./tree-rings";

function formatDay(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleString("en-us", {
    month: "short",
    day: "numeric",
  });
}

export function BlogPosts({
  headingLevel: Heading = "h2",
}: {
  headingLevel?: "h2" | "h3";
}): JSX.Element {
  const posts = getBlogPosts().sort((a, b) =>
    b.metadata.publishedAt.localeCompare(a.metadata.publishedAt)
  );
  const years = Array.from(
    new Set(posts.map((post) => post.metadata.publishedAt.slice(0, 4)))
  );

  return (
    <div className='flex flex-col'>
      {years.map((year) => {
        const yearPosts = posts.filter((post) =>
          post.metadata.publishedAt.startsWith(year)
        );

        return (
          <section
            key={year}
            className='grid gap-4 sm:grid-cols-[12rem_1fr] border-t border-line py-8'
          >
            <div className='flex items-center gap-3 self-start'>
              {/* One growth ring per post that year */}
              <TreeRings
                rings={yearPosts.length}
                className='size-12 shrink-0 text-aspen'
              />
              <div>
                <Heading className='text-2xl leading-tight font-extrabold tracking-tight'>
                  {year}
                </Heading>
                <p className='text-sm text-muted'>
                  {yearPosts.length} {yearPosts.length === 1 ? "post" : "posts"}
                </p>
              </div>
            </div>
            <ul className='flex flex-col gap-5 sm:pt-2'>
              {yearPosts.map((post) => (
                <li key={post.slug}>
                  <Link
                    className='flex flex-col-reverse gap-x-6 sm:flex-row sm:items-baseline sm:justify-between'
                    href={`/blog/${post.slug}`}
                  >
                    <span className='text-lg sm:text-xl font-semibold tracking-tight text-pretty'>
                      <span className='draw-underline'>
                        {post.metadata.title}
                      </span>
                    </span>
                    <time
                      dateTime={post.metadata.publishedAt}
                      className='text-sm text-muted whitespace-nowrap'
                    >
                      {formatDay(post.metadata.publishedAt)}
                    </time>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
