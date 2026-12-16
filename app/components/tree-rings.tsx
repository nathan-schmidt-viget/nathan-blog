import type { JSX, SVGProps } from "react";

// A slightly lopsided circle, so the rings look grown rather than drawn
const RING =
  "M50 3 C77 2 97 22 97 49 C98 77 78 97 51 97 C23 98 3 78 3 51 C2 23 22 4 50 3Z";

/** A log cross-section: a bark edge with `rings` growth rings inside it */
export function TreeRings({
  rings,
  ...props
}: { rings: number } & SVGProps<SVGSVGElement>): JSX.Element {
  return (
    <svg aria-hidden='true' viewBox='0 0 100 100' {...props}>
      <path d={RING} fill='currentColor' />
      {Array.from({ length: rings }, (_, index) => {
        const scale = (index + 1) / (rings + 1);
        // Pull the heart of the tree off center
        const drift = (1 - scale) * 6;
        return (
          <path
            key={index}
            d={RING}
            transform={`translate(${50 - 50 * scale - drift} ${
              50 - 50 * scale + drift
            }) scale(${scale})`}
            fill='none'
            className='stroke-slate'
            strokeOpacity={0.6}
            strokeWidth={2}
            vectorEffect='non-scaling-stroke'
          />
        );
      })}
    </svg>
  );
}
