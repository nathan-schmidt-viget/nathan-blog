"use client";

import { useLayoutEffect, useState, type JSX } from "react";
import { getPick, setPick, timesOfDay } from "app/utils/time-of-day";

/**
 * Lets visitors see the landscape at another time of day. Sits in the bottom
 * right corner of the `.sky`, above the curve of the ground.
 */
export function TimePicker(): JSX.Element {
  const [value, setValue] = useState("auto");

  // Before paint, so a new page never flashes "Auto" over an earlier pick
  useLayoutEffect(() => setValue(getPick() ?? "auto"), []);

  return (
    <div className='absolute right-4 sm:right-6 bottom-[calc(max(1rem,2.8vw)+0.5rem)] text-ink'>
      <select
        aria-label='Time of day'
        autoComplete='off'
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          setPick(timesOfDay.find((time) => time === event.target.value));
        }}
        className='appearance-none cursor-pointer rounded-sm border border-line bg-panel py-1 pl-2.5 pr-7 text-base sm:text-sm font-semibold tracking-tight'
      >
        {["auto", ...timesOfDay].map((option) => (
          <option key={option} value={option}>
            {option[0].toUpperCase() + option.slice(1)}
          </option>
        ))}
      </select>
      <svg
        aria-hidden='true'
        width='10'
        height='6'
        viewBox='0 0 10 6'
        fill='none'
        stroke='currentColor'
        strokeWidth='1.75'
        className='pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2'
      >
        <path d='M1 1l4 4 4-4' />
      </svg>
    </div>
  );
}
