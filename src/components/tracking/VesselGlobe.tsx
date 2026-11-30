"use client";
// Night-side globe with the vessel's ocean route (great circle), sailed part in blue, and the
// ship where it is now. The globe turns slowly towards the ship when a vessel is shown.
import { useEffect, useMemo, useState } from "react";
import { geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from "d3-geo";
import * as topojson from "topojson-client";
import worldTopo from "world-atlas/countries-110m.json";
import type { LatLng } from "./demo-data";

const S = 640;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const land = topojson.feature(worldTopo as any, (worldTopo as any).objects.countries) as any;
const graticule = geoGraticule10();

export default function VesselGlobe({
  from,
  to,
  progress,
  fromLabel,
  toLabel,
  badge,
}: {
  from: LatLng;
  to: LatLng;
  progress: number;
  fromLabel: string;
  toLabel: string;
  badge: string;
}) {
  const ship = useMemo(() => geoInterpolate(from, to)(progress) as LatLng, [from, to, progress]);
  // Centre slightly east of the ship so the destination stays on the visible side.
  const target = useMemo<[number, number]>(() => [-(ship[0] + 18), -Math.max(-35, Math.min(35, ship[1] + 8))], [ship]);
  const [rotate, setRotate] = useState<[number, number]>(target);

  // Ease the globe to the new vessel instead of jumping.
  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const begin = rotate;
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / 900);
      const e = 1 - (1 - k) ** 3;
      setRotate([begin[0] + (target[0] - begin[0]) * e, begin[1] + (target[1] - begin[1]) * e]);
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target[0], target[1]]);

  const g = useMemo(() => {
    const projection = geoOrthographic().scale(S * 0.42).translate([S / 2, S / 2]).rotate(rotate).clipAngle(90);
    const path = geoPath(projection);
    const interp = geoInterpolate(from, to);
    const line = (a: number, b: number) => ({
      type: "LineString" as const,
      coordinates: Array.from({ length: 41 }, (_, i) => interp(a + ((b - a) * i) / 40)),
    });
    // A point is on the visible hemisphere when the projection returns it within the clip.
    const visible = (c: LatLng) => {
      const r = projection.rotate();
      const toRad = Math.PI / 180;
      const lon = (c[0] + r[0]) * toRad, lat = c[1] * toRad, lat0 = -r[1] * toRad;
      return Math.sin(lat0) * Math.sin(lat) + Math.cos(lat0) * Math.cos(lat) * Math.cos(lon) > 0;
    };
    const pt = (c: LatLng) => (visible(c) ? (projection(c) as [number, number]) : null);
    return {
      sphere: path({ type: "Sphere" }) ?? "",
      graticule: path(graticule) ?? "",
      land: path(land) ?? "",
      sailed: path(line(0, progress)) ?? "",
      ahead: path(line(progress, 1)) ?? "",
      from: pt(from),
      to: pt(to),
      ship: pt(ship),
    };
  }, [rotate, from, to, ship, progress]);

  const tag = (p: [number, number] | null, text: string, dx: number, dy: number) => {
    if (!p) return null;
    const w = text.length * 8 + 24;
    const x = Math.max(4, Math.min(S - w - 4, p[0] + dx));
    return (
      <g>
        <rect x={x} y={p[1] + dy} width={w} height={32} rx={8} fill="#0b1322" stroke="rgba(255,255,255,0.14)" />
        <text x={x + w / 2} y={p[1] + dy + 21} textAnchor="middle" fill="#fff" fontSize={14} fontWeight={600}>{text}</text>
      </g>
    );
  };

  return (
    <svg viewBox={`0 0 ${S} ${S}`} className="block h-full w-full" role="img" aria-label={`Vessel route from ${fromLabel} to ${toLabel}`}>
      <defs>
        <radialGradient id="vg-ocean" cx="40%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#1d3a6b" />
          <stop offset="100%" stopColor="#081633" />
        </radialGradient>
        <radialGradient id="vg-glow" cx="50%" cy="50%" r="50%">
          <stop offset="80%" stopColor="#6c5ce7" stopOpacity={0.35} />
          <stop offset="100%" stopColor="#6c5ce7" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={S} height={S} fill="#04060f" />
      <circle cx={S / 2} cy={S / 2} r={S * 0.42 + 26} fill="url(#vg-glow)" />
      <path d={g.sphere} fill="url(#vg-ocean)" />
      <path d={g.graticule} fill="none" stroke="rgba(255,255,255,0.05)" />
      <path d={g.land} fill="#2f4a3a" stroke="#56705c" strokeWidth={0.5} />
      <path d={g.ahead} fill="none" stroke="#7cc6ff" strokeWidth={2.5} strokeDasharray="2 6" strokeLinecap="round" />
      <path d={g.sailed} fill="none" stroke="#3b82f6" strokeWidth={4} strokeLinecap="round" />
      {g.from && <circle cx={g.from[0]} cy={g.from[1]} r={8} fill="#fff" stroke="#0b1322" strokeWidth={3} />}
      {g.to && <circle cx={g.to[0]} cy={g.to[1]} r={9} fill="#0b1322" stroke="#fc0b05" strokeWidth={5} />}
      {tag(g.from, fromLabel, -30, 14)}
      {tag(g.to, toLabel, -120, 16)}
      {g.ship && (
        <g transform={`translate(${g.ship[0]},${g.ship[1]})`}>
          <circle r={26} fill="#0b1322" stroke="#3b82f6" strokeWidth={4} />
          <g transform="translate(-12,-12)" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1s1.2 1 2.5 1c2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
            <path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.94 5.34 2.81 7.76" />
            <path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6" />
            <path d="M12 10v4M12 2v3" />
          </g>
          {tag([0, 0], badge, 34, -16)}
        </g>
      )}
    </svg>
  );
}
