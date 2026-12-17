/**
 * Roughly where the visitor is, from the IP geolocation headers Vercel adds to
 * each request, so the Earth exploration can turn to face them. Answers
 * `null` where those headers are missing, as in local development.
 */

export type VisitorLocation = { lat: number; lon: number; city: string | null } | null;

// Per visitor, so never prerendered or cached
export const dynamic = "force-dynamic";

export function GET(request: Request): Response {
  const h = request.headers;
  const lat = Number.parseFloat(h.get("x-vercel-ip-latitude") ?? "");
  const lon = Number.parseFloat(h.get("x-vercel-ip-longitude") ?? "");
  const city = h.get("x-vercel-ip-city");

  const location: VisitorLocation =
    Number.isFinite(lat) && Number.isFinite(lon)
      ? { lat, lon, city: city ? decodeURIComponent(city) : null }
      : null;

  return Response.json(location, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
