import Link from "next/link";
import type { ReactNode } from "react";

/** A linked card with a box-jointed edge that closes up on hover */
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
      className='group flex h-full bg-panel border border-line rounded-sm overflow-hidden transition-colors hover:border-walnut dark:hover:border-maple focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blaze'
      {...(external && { target: "_blank", rel: "noopener noreferrer" })}
    >
      <span
        aria-hidden='true'
        className='box-joint w-5 shrink-0 -translate-x-2 transition-transform duration-300 group-hover:translate-x-0 group-focus-visible:translate-x-0 motion-reduce:transition-none'
      />
      <div className='flex flex-col gap-3 items-start min-w-0 py-6 pl-3 pr-6'>
        <Heading className='text-2xl font-bold tracking-tight text-balance group-hover:underline group-focus-visible:underline decoration-blaze decoration-2 underline-offset-4'>
          {title}
        </Heading>
        {tag && (
          <p className='text-xs font-bold bg-aspen text-[#12271f] px-2 py-1 rounded-sm'>
            {tag}
          </p>
        )}
        <div className='text-muted text-pretty'>{children}</div>
      </div>
    </Link>
  );
}
