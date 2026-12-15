"use client";

import { useEffect, useRef } from "react";

/**
 * A panorama rebuilt as a 3D scene. The still image is what visitors see until
 * WebGL is ready, and all they see with reduced motion on.
 *
 * Goes inside a `.sky`, which sets its height: a short band of treeline, or
 * the full view with `.sky-summit`.
 */
export function Landscape(): JSX.Element {
  const frameRef = useRef<HTMLDivElement>(null);
  const posterRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    const poster = posterRef.current;
    const canvas = canvasRef.current;
    if (!frame || !poster || !canvas) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dispose: (() => void) | undefined;
    let run = 0;

    const sync = () => {
      const current = ++run;
      dispose?.();
      dispose = undefined;
      if (reducedMotion.matches) return;

      import("./landscape-scene")
        .then(({ createScene }) => createScene({ frame, poster, canvas }))
        .then((cleanup) => {
          if (current === run) dispose = cleanup;
          else cleanup();
        })
        .catch((error) => {
          // The still image stays up
          console.warn("3D landscape unavailable:", error);
        });
    };

    sync();
    reducedMotion.addEventListener("change", sync);
    return () => {
      run++;
      reducedMotion.removeEventListener("change", sync);
      dispose?.();
    };
  }, []);

  return (
    <div
      ref={frameRef}
      aria-hidden='true'
      className='landscape relative overflow-hidden'
    >
      <div className='landscape-moon' />
      <div ref={posterRef} className='landscape-photo'>
        <img src='/landscape/poster.webp' alt='' width={2048} height={466} />
      </div>
      <canvas
        ref={canvasRef}
        className='landscape-canvas absolute inset-0 w-full h-full invisible'
      />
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
    </div>
  );
}
