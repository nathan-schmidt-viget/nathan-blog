import Link from "next/link";
import type { ReactNode } from "react";

/** A linked card */
export function Board({
  href,
  title,
  tag,
  external = false,
  headingLevel: Heading = "h2",
  children,
}: {
  href: string;
  title: string;
  tag?: ReactNode;
  external?: boolean;
  headingLevel?: "h2" | "h3";
  children: ReactNode;
}): JSX.Element {
  return (
    <Link
      href={href}
      className='flex h-full bg-panel border border-line rounded-sm transition duration-300 ease-glide hover:border-ink hover:shadow-lg motion-safe:hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink'
      {...(external && { target: "_blank", rel: "noopener noreferrer" })}
    >
      <div className='flex flex-col gap-3 items-start min-w-0 p-6'>
        <Heading className='text-2xl font-bold tracking-tight text-balance'>
          <span className='draw-underline'>{title}</span>
        </Heading>
        {tag && (
          <p className='text-xs font-bold bg-aspen text-[#2c2c2e] px-2 py-1 rounded-sm'>
            {tag}
          </p>
        )}
        <div className='text-muted text-pretty'>{children}</div>
      </div>
    </Link>
  );
}
