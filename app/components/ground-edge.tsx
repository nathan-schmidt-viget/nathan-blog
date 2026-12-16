import type { JSX } from "react";

/** The curve of the ground along the bottom of the `.landscape` */
export function GroundEdge(): JSX.Element {
  return (
    <svg
      viewBox='0 0 1440 40'
      preserveAspectRatio='none'
      className='absolute inset-x-0 -bottom-px w-full h-[max(1rem,2.8vw)]'
    >
      <path
        d='M0 24 C240 0 480 32 760 18 S1200 -2 1440 22 V41 H0Z'
        className='fill-ground'
      />
    </svg>
  );
}
