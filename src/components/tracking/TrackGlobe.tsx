"use client";
// Globe for real AIS data from the Draygo API: the recent track (as reported) and the vessel's
// current position. Used by the live container and vessel tracking pages.
import { useEffect, useMemo, useRef, useState } from "react";
import { geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import * as topojson from "topojson-client";
import worldTopo from "world-atlas/countries-110m.json";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const land = topojson.feature(worldTopo as any, (worldTopo as any).objects.countries) as any;
const graticule = geoGraticule10();

export type Pt = [number, number]; // [lon, lat]

export default function TrackGlobe({ track, position, label }: { track: Pt[]; position: Pt | null; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const update = () => setSize(Math.min(el.clientWidth, el.clientHeight));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const ship = position ?? track[track.length - 1] ?? null;
  const g = useMemo(() => {
    if (!size) return null;
    const center: Pt = ship ?? [-40, 25];
    const projection = geoOrthographic().scale(size * 0.44).translate([size / 2, size / 2]).rotate([-center[0], -center[1] * 0.8]).clipAngle(90);
    const path = geoPath(projection);
    return {
      sphere: path({ type: "Sphere" }) ?? "",
      graticule: path(graticule) ?? "",
      land: path(land) ?? "",
      track: track.length > 1 ? path({ type: "LineString", coordinates: track }) ?? "" : "",
      ship: ship ? (projection(ship) as [number, number] | null) : null,
    };
  }, [size, track, ship]);

  return (
    <div ref={box} className="grid h-full w-full place-items-center" style={{ background: "#04060f" }}>
      {g && (
        <svg width={size} height={size} role="img" aria-label={`Vessel position${ship ? ` ${ship[1].toFixed(2)}, ${ship[0].toFixed(2)}` : ""}`}>
          <defs>
            <radialGradient id="tg-ocean" cx="40%" cy="35%" r="75%">
              <stop offset="0%" stopColor="#1d3a6b" />
              <stop offset="100%" stopColor="#081633" />
            </radialGradient>
          </defs>
          <circle cx={size / 2} cy={size / 2} r={size * 0.44 + 14} fill="#6c5ce7" opacity={0.12} />
          <path d={g.sphere} fill="url(#tg-ocean)" />
          <path d={g.graticule} fill="none" stroke="rgba(255,255,255,0.05)" />
          <path d={g.land} fill="#2f4a3a" stroke="#56705c" strokeWidth={0.5} />
          {g.track && <path d={g.track} fill="none" stroke="#3b82f6" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />}
          {g.ship && (
            <g transform={`translate(${g.ship[0]},${g.ship[1]})`}>
              <circle r={22} fill="#3b82f6" opacity={0.25}>
                <animate attributeName="r" values="18;28;18" dur="2.2s" repeatCount="indefinite" />
              </circle>
              <circle r={14} fill="#0b1322" stroke="#3b82f6" strokeWidth={4} />
              <circle r={4} fill="#fff" />
              {label && (
                <g transform="translate(22,-15)">
                  <rect width={label.length * 7.4 + 20} height={30} rx={7} fill="#0b1322" stroke="rgba(255,255,255,0.16)" />
                  <text x={(label.length * 7.4 + 20) / 2} y={20} textAnchor="middle" fill="#fff" fontSize={13} fontWeight={600}>{label}</text>
                </g>
              )}
            </g>
          )}
        </svg>
      )}
    </div>
  );
}
