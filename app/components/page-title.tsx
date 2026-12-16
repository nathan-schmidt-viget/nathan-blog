import type { JSX, ReactNode } from "react";

/** Page title on its own, with no image or landscape behind it */
export function PageTitle({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}): JSX.Element {
  return (
    <div className='max-w-5xl mx-auto px-6 pt-10 sm:pt-14'>
      <h1 className='title max-w-4xl text-4xl sm:text-6xl font-extrabold tracking-tighter text-balance'>
        {title}
      </h1>
      {children}
    </div>
  );
}
