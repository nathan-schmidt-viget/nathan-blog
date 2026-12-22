/**
 * Current temperature and wind on a global grid, for the Earth exploration.
 *
 * Open-Meteo counts every location in a request as one API call, and its free
 * tier allows 600 a minute and 10,000 a day. A 10° grid is 576 locations, so
 * we fetch it at most every two hours (about 7,000 calls a day).
 */

const STEP = 10;
const LAT0 = -75;
const ROWS = 16; // -75° to 75°; the globe clamps to the nearest row beyond that
const LON0 = -180;
const COLS = 36;
const CHUNK = 200; // locations per request, to keep URLs a sensible length
const REVALIDATE_SECONDS = 7200;

export type WeatherGrid = {
  /** ISO time of the readings, in UTC */
  time: string;
  lat0: number;
  lon0: number;
  step: number;
  rows: number;
  cols: number;
  /** Row-major from the southernmost row: temperature in °C */
  t: number[];
  /** Wind at 10 m: east and north components in m/s */
  u: number[];
  v: number[];
};

type Current = {
  time: string;
  temperature_2m: number;
  wind_speed_10m: number;
  wind_direction_10m: number;
};

// Rendered per request so `next build` never calls Open-Meteo; the fetches
// themselves are cached below, which is what keeps us under the rate limit.
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const lats: number[] = [];
  const lons: number[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      lats.push(LAT0 + r * STEP);
      lons.push(LON0 + c * STEP);
    }
  }

  const grid: WeatherGrid = {
    time: "",
    lat0: LAT0,
    lon0: LON0,
    step: STEP,
    rows: ROWS,
    cols: COLS,
    t: [],
    u: [],
    v: [],
  };

  try {
    for (let i = 0; i < lats.length; i += CHUNK) {
      const url = new URL("https://api.open-meteo.com/v1/forecast");
      url.searchParams.set("latitude", lats.slice(i, i + CHUNK).join(","));
      url.searchParams.set("longitude", lons.slice(i, i + CHUNK).join(","));
      url.searchParams.set(
        "current",
        "temperature_2m,wind_speed_10m,wind_direction_10m"
      );
      url.searchParams.set("wind_speed_unit", "ms");
      url.searchParams.set("timezone", "GMT");

      const res = await fetch(url, { next: { revalidate: REVALIDATE_SECONDS } });
      if (!res.ok) throw new Error(`Open-Meteo answered ${res.status}`);
      const places: { current: Current }[] = await res.json();

      for (const { current } of places) {
        grid.time ||= `${current.time}Z`;
        const speed = current.wind_speed_10m;
        // Meteorological direction is where the wind comes FROM
        const from = (current.wind_direction_10m * Math.PI) / 180;
        grid.t.push(Math.round(current.temperature_2m * 10) / 10);
        grid.u.push(Math.round(-speed * Math.sin(from) * 10) / 10);
        grid.v.push(Math.round(-speed * Math.cos(from) * 10) / 10);
      }
    }
  } catch (error) {
    console.error("Weather fetch failed:", error);
    return Response.json(
      { error: "Weather is unavailable right now." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  return Response.json(grid, {
    headers: {
      "Cache-Control": `public, s-maxage=${REVALIDATE_SECONDS}, stale-while-revalidate=600`,
    },
  });
}
