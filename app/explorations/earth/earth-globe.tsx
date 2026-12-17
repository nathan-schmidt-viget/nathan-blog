"use client";

import { useEffect, useRef, type JSX } from "react";
import "./earth.css";

/**
 * A 3D Earth with the sun rising behind it, live wind and temperature from
 * /api/weather, and locations you can plot. The scene loads after the page
 * so three.js stays out of the main bundle.
 */
export function EarthGlobe(): JSX.Element {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let dispose: (() => void) | undefined;
    let cancelled = false;

    import("./earth-scene").then(({ createEarth }) => {
      // React mounts twice in development; only the latest mount builds a scene
      if (!cancelled) dispose = createEarth(root);
    });

    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);

  return (
    <div ref={rootRef} className='earth'>
      <canvas data-el='canvas' aria-label='3D view of Earth with the Sun behind it' />
      <div data-el='labels' className='earth-labels' />
      <p className='earth-hint'>Drag to orbit · scroll or pinch to zoom</p>

      <div className='earth-info'>
        <strong>Weather</strong>
        <span data-el='wx-time' />
        <div data-el='temp-key' hidden>
          <div className='earth-ramp' />
          <div className='earth-ramp-labels'>
            <span>−40°C</span>
            <span>0°</span>
            <span>20°</span>
            <span>40°</span>
          </div>
        </div>
        <span className='earth-muted'>
          Hover the globe for local readings · data:{" "}
          <a href='https://open-meteo.com/' target='_blank' rel='noreferrer'>
            Open-Meteo
          </a>
        </span>
      </div>

      <aside data-el='panel' className='earth-panel' hidden>
        <h2>Plot locations</h2>
        <p>
          One per line: name, latitude, longitude, value. Value is optional and
          sets bar height. While this panel is open, click the globe to add a
          point.
        </p>
        <textarea
          data-el='csv'
          rows={9}
          spellCheck={false}
          aria-label='Locations, one per line'
        />
        <div className='earth-row'>
          <button type='button' data-el='plot' className='earth-primary'>
            Plot
          </button>
          <button type='button' data-el='sample'>
            Sample data
          </button>
          <button type='button' data-el='clear'>
            Clear
          </button>
        </div>
        <p data-el='err' className='earth-err' hidden />
        <ul data-el='list' className='earth-list' />
        <p data-el='note' className='earth-muted'>
          Sample data: approximate metro populations, in millions.
        </p>
      </aside>

      <nav className='earth-controls' aria-label='Globe controls'>
        <button type='button' data-el='reset'>
          Sunrise view
        </button>
        <button type='button' data-el='find'>
          Find me
        </button>
        <button type='button' data-el='orbit' aria-pressed='false'>
          Auto-orbit
        </button>
        <button type='button' data-el='spin' aria-pressed='false'>
          Spin Earth
        </button>
        <button type='button' data-el='wind' aria-pressed='false'>
          Wind
        </button>
        <button type='button' data-el='temp' aria-pressed='false'>
          Temperature
        </button>
        <button type='button' data-el='data' aria-pressed='false'>
          Data
        </button>
      </nav>

      <div data-el='probe' className='earth-probe' hidden />
      <div data-el='load' className='earth-load'>
        Loading Earth…
      </div>
    </div>
  );
}
