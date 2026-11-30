// Mapbox settings shared by the public map pages. Same look as the Draygo dashboard
// (draygo-mono-repo/apps/dashboard/src/lib/mapbox.ts): Mapbox Standard with the "night" light
// preset (navy water, slate land, a globe with stars when zoomed out).

/** Public Mapbox token (pk.*), baked in at build time. Empty: the pages use their SVG maps. */
export const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "";
export const MAPBOX_STYLE = "mapbox://styles/mapbox/standard";
export const MAPBOX_STYLE_CONFIG = { basemap: { lightPreset: "night" } } as const;
export const ROUTE_RED = "#f2222b";

export type LngLat = [number, number];

/** Real road route between points (Mapbox Directions); null when unavailable. */
export async function drivingRoute(points: LngLat[], signal?: AbortSignal): Promise<LngLat[] | null> {
  if (!MAPBOX_TOKEN || points.length < 2) return null;
  const coords = points.map(([lng, lat]) => `${lng.toFixed(5)},${lat.toFixed(5)}`).join(";");
  const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${coords}?geometries=geojson&overview=full&access_token=${encodeURIComponent(MAPBOX_TOKEN)}`;
  try {
    const res = await fetch(url, { signal });
    if (!res.ok) return null;
    const data = (await res.json()) as { routes?: { geometry?: { coordinates?: LngLat[] } }[] };
    const line = data.routes?.[0]?.geometry?.coordinates;
    return line && line.length > 1 ? line : null;
  } catch {
    return null;
  }
}

/** Point at `t` (0..1) along a line (by distance), and the line split there. */
export function splitAt(line: LngLat[], t: number) {
  const seg = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1]));
  const total = seg.reduce((a, b) => a + b, 0);
  let left = total * Math.max(0, Math.min(1, t));
  for (let i = 0; i < seg.length; i++) {
    if (left <= seg[i]) {
      const k = seg[i] ? left / seg[i] : 0;
      const at: LngLat = [line[i][0] + (line[i + 1][0] - line[i][0]) * k, line[i][1] + (line[i + 1][1] - line[i][1]) * k];
      return { at, done: [...line.slice(0, i + 1), at], todo: [at, ...line.slice(i + 1)] };
    }
    left -= seg[i];
  }
  const end = line[line.length - 1];
  return { at: end, done: line, todo: [end] };
}

/** Circle polygon (geofence ring) of `meters` around a point. */
export function circleRing([lng, lat]: LngLat, meters: number, steps = 64): LngLat[] {
  const out: LngLat[] = [];
  const dLat = meters / 111_320;
  const dLng = meters / (111_320 * Math.cos((lat * Math.PI) / 180));
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    out.push([lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)]);
  }
  return out;
}

/** DOM marker: round pin like the dashboard's pickup / drop-off pins. */
export function pinElement(kind: "pickup" | "drop", label: string): HTMLDivElement {
  const el = document.createElement("div");
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", label);
  el.style.cssText = kind === "pickup"
    ? "width:20px;height:20px;border-radius:9999px;background:#fff;border:5px solid #0b1322;box-shadow:0 0 0 2px #fff,0 2px 6px rgba(0,0,0,.5)"
    : "width:22px;height:22px;border-radius:9999px;background:#0b1322;border:6px solid #f2222b;box-shadow:0 2px 6px rgba(0,0,0,.5)";
  return el;
}

/** DOM marker: vehicle in a pulsing ring (truck or ship). */
export function vehicleElement(kind: "truck" | "ship", label: string): HTMLDivElement {
  const el = document.createElement("div");
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", label);
  const ring = kind === "truck" ? "#f2222b" : "#3b82f6";
  const fill = kind === "truck" ? "#fff" : "#0b1322";
  const stroke = kind === "truck" ? "#0b1322" : "#fff";
  const icon = kind === "truck"
    ? `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"><rect x="1" y="5" width="13" height="10" rx="1"/><path d="M14 8h4l4 4v3h-8z"/><circle cx="5.5" cy="18" r="2" fill="${fill}"/><circle cx="18" cy="18" r="2" fill="${fill}"/></svg>`
    : `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1s1.2 1 2.5 1c2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.94 5.34 2.81 7.76"/><path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"/><path d="M12 10v4M12 2v3"/></svg>`;
  el.innerHTML = `<div style="position:relative;width:52px;height:52px;display:grid;place-items:center">
    <span style="position:absolute;inset:0;border-radius:9999px;background:${ring};opacity:.28;animation:dgPulse 2.2s ease-in-out infinite"></span>
    <span style="position:relative;width:44px;height:44px;border-radius:9999px;background:${fill};border:4px solid ${ring};display:grid;place-items:center;box-shadow:0 2px 8px rgba(0,0,0,.5)">${icon}</span>
  </div>`;
  return el;
}

/** Small dark label next to a marker. */
export function labelElement(text: string): HTMLDivElement {
  const el = document.createElement("div");
  el.textContent = text;
  el.style.cssText = "padding:5px 10px;border-radius:8px;background:#0b1322;color:#fff;font:600 12.5px/1.2 system-ui,sans-serif;border:1px solid rgba(255,255,255,.16);white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.4)";
  return el;
}
