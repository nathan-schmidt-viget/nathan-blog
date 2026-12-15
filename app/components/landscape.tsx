"use client";

import clsx from "clsx";
import { useEffect, useRef } from "react";

/**
 * A panorama rebuilt as a 3D scene. The still image is what visitors see until
 * WebGL is ready, and all they see with reduced motion on.
 *
 * `summit` is the homepage view; `treeline` is the shorter band on inner pages.
 */
export function Landscape({
  view,
}: {
  view: "summit" | "treeline";
}): JSX.Element {
  const frameRef = useRef<HTMLDivElement>(null);
  const posterRef = useRef<HTMLImageElement>(null);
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
      className={clsx(
        "landscape relative overflow-hidden",
        view === "summit" ? "h-[max(18rem,32vw)]" : "h-[max(10rem,20vw)]"
      )}
    >
      <img
        ref={posterRef}
        src='/landscape/poster.webp'
        alt=''
        width={2048}
        height={466}
        className='landscape-photo'
      />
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
