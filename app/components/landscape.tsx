"use client";

import { useEffect, useRef, type JSX } from "react";
import { GroundEdge } from "./ground-edge";
import { TimePicker } from "./time-picker";

/*
 * The still image's width, from `--photo-width` and `--landscape-height` in
 * global.css. On 3x phones the band claims to be narrower, as 2x is sharp enough.
 */
const BAND_SIZES =
  "(max-width: 700px) and (min-resolution: 2.5dppx) 510px, max(758px, 107vw)";
const SUMMIT_SIZES = "max(1365px, 152vw)";

/**
 * A panorama rebuilt as a 3D scene. The still image is what visitors see until
 * WebGL is ready, and all they see with reduced motion on.
 *
 * Goes inside a `.sky`, which sets its height: a short band of treeline, or
 * the full view with `.sky-summit`, which needs the `summit` prop here too so
 * the browser picks a large enough image.
 */
export function Landscape({
  summit = false,
}: {
  summit?: boolean;
}): JSX.Element {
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
        .then(async ({ createScene }) => {
          // Scenes share the canvas, so one that's already been replaced (as
          // when React mounts twice in development) mustn't touch it
          if (current !== run) return;
          const cleanup = await createScene({ frame, poster, canvas });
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
    <>
      <div
        ref={frameRef}
        aria-hidden='true'
        className='landscape relative overflow-hidden'
      >
        <div className='landscape-moon' />
        <div ref={posterRef} className='landscape-photo'>
          <img
            sizes={summit ? SUMMIT_SIZES : BAND_SIZES}
            srcSet='/landscape/poster-1024.webp 1024w, /landscape/poster-1536.webp 1536w, /landscape/poster.webp 2048w'
            src='/landscape/poster.webp'
            alt=''
            width={2048}
            height={466}
          />
        </div>
        <canvas
          ref={canvasRef}
          className='landscape-canvas absolute inset-0 w-full h-full invisible'
        />
        <GroundEdge />
      </div>
      <TimePicker />
    </>
  );
}
