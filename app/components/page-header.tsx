import type { ReactNode } from "react";
import { Landscape } from "./landscape";

/** Page title set in the sky above the treeline */
export function PageHeader({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}): JSX.Element {
  return (
    <div className='bg-gradient-to-b from-sky-high to-sky text-title overflow-hidden'>
      <div className='max-w-5xl mx-auto px-6 pt-10 sm:pt-14 pb-6'>
        <h1 className='title max-w-4xl text-4xl sm:text-6xl font-extrabold tracking-tighter text-balance'>
          {title}
        </h1>
        {children}
      </div>
      <Landscape view='treeline' />
    </div>
  );
}
