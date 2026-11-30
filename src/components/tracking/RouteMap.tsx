"use client";
// SVG fallback for the Mapbox road map (used when no Mapbox token is configured): dark map with
// state lines and city names, the driven part in red, the remaining part in blue and the truck.
// Drawn at the panel's real pixel size, so nothing is cropped and text keeps its size.
import { useEffect, useMemo, useRef, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import * as topojson from "topojson-client";
import usTopo from "@/data/us-states-10m.json";
import type { LatLng } from "./demo-data";
import { CITIES } from "./quote-model";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const states = topojson.feature(usTopo as any, (usTopo as any).objects.states) as any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const borders = topojson.mesh(usTopo as any, (usTopo as any).objects.states, (a: unknown, b: unknown) => a !== b) as any;

/** Point at `t` (0..1) along a polyline, plus the split for driven / remaining parts. */
function along(route: LatLng[], t: number) {
  const seg = route.slice(1).map((p, i) => Math.hypot(p[0] - route[i][0], p[1] - route[i][1]));
  const total = seg.reduce((a, b) => a + b, 0);
  let left = total * t;
  for (let i = 0; i < seg.length; i++) {
    if (left <= seg[i]) {
      const k = seg[i] ? left / seg[i] : 0;
      const a = route[i], b = route[i + 1];
      const at: LatLng = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      return { at, done: [...route.slice(0, i + 1), at], todo: [at, ...route.slice(i + 1)] };
    }
    left -= seg[i];
  }
  const end = route[route.length - 1];
  return { at: end, done: route, todo: [end] };
}

function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

export default function RouteMap({
  route,
  progress,
  fromLabel,
  toLabel,
  badge,
  showTruck = true,
}: {
  route: LatLng[];
  progress: number;
  fromLabel: string;
  toLabel: string;
  badge: string;
  /** false: plain route (e.g. a quote), no truck marker. */
  showTruck?: boolean;
}) {
  const [box, { w, h }] = useSize<HTMLDivElement>();

  const view = useMemo(() => {
    if (!w || !h) return null;
    // Fit the lane with room around it for labels and context; never zoom in past city level.
    const padX = Math.max(90, w * 0.22), padY = Math.max(80, h * 0.26);
    const projection = geoMercator().fitExtent([[padX, padY], [w - padX, h - padY]], { type: "LineString", coordinates: route });
    const maxScale = 9000;
    if (projection.scale() > maxScale) {
      const mid = projection.invert!([w / 2, h / 2])!;
      projection.scale(maxScale).translate([w / 2, h / 2]);
      const off = projection(mid)!;
      projection.translate([w - off[0], h - off[1]]);
    }
    const path = geoPath(projection);
    const { at, done, todo } = along(route, progress);
    const p = (c: LatLng) => projection(c) as [number, number];
    const ends = [p(route[0]), p(route[route.length - 1])];
    const cities = CITIES.map(([name, pos]) => ({ name: name.replace(/\b\w/g, (c) => c.toUpperCase()), xy: p(pos) }))
      .filter(({ xy: [x, y] }) => x > 20 && x < w - 90 && y > 20 && y < h - 20)
      .filter(({ xy }) => ends.every(([ex, ey]) => Math.hypot(xy[0] - ex, xy[1] - ey) > 70));
    return {
      states: path(states) ?? "",
      borders: path(borders) ?? "",
      done: path({ type: "LineString", coordinates: done }) ?? "",
      todo: path({ type: "LineString", coordinates: todo }) ?? "",
      truck: p(at),
      start: ends[0],
      end: ends[1],
      cities,
    };
  }, [route, progress, w, h]);

  /** A label box that always stays inside the panel. */
  const tag = (x: number, y: number, text: string, key: string) => {
    if (!text) return null;
    const bw = text.length * 7.6 + 22;
    const left = Math.max(8, Math.min(w - bw - 8, x - bw / 2));
    const top = Math.max(8, Math.min(h - 38, y));
    return (
      <g key={key}>
        <rect x={left} y={top} width={bw} height={30} rx={7} fill="#0b1322" stroke="rgba(255,255,255,0.16)" />
        <text x={left + bw / 2} y={top + 20} textAnchor="middle" fill="#fff" fontSize={13} fontWeight={600}>{text}</text>
      </g>
    );
  };

  return (
    <div ref={box} className="h-full w-full" style={{ background: "#141d29" }}>
      {view && (
        <svg width={w} height={h} className="block" role="img" aria-label={`Route from ${fromLabel} to ${toLabel}`}>
          <path d={view.states} fill="#232d2c" />
          <path d={view.borders} fill="none" stroke="#56645f" strokeWidth={1} strokeDasharray="5 4" />
          {view.cities.map((c) => (
            <g key={c.name} transform={`translate(${c.xy[0]},${c.xy[1]})`}>
              <circle r={2.5} fill="#cbd5e1" />
              <text x={6} y={4} fill="#cbd5e1" fontSize={12}>{c.name}</text>
            </g>
          ))}
          <path d={view.todo} fill="none" stroke="#7cc6ff" strokeWidth={4} strokeLinecap="round" opacity={0.9} />
          <path d={view.done} fill="none" stroke="#ef4444" strokeWidth={5} strokeLinecap="round" />
          <circle cx={view.start[0]} cy={view.start[1]} r={8} fill="#fff" stroke="#0b1322" strokeWidth={3} />
          <circle cx={view.end[0]} cy={view.end[1]} r={9} fill="#0b1322" stroke="#ef4444" strokeWidth={4} />
          {tag(view.start[0], view.start[1] + 16, fromLabel, "from")}
          {/* Ends close together (short lane): destination label above its point so they do not overlap. */}
          {tag(view.end[0], Math.hypot(view.end[0] - view.start[0], view.end[1] - view.start[1]) < 140 ? view.end[1] - 46 : view.end[1] + 16, toLabel, "to")}
          {showTruck && (
            <>
              <g transform={`translate(${view.truck[0]},${view.truck[1]})`}>
                <circle r={26} fill="#ef4444" opacity={0.25}>
                  <animate attributeName="r" values="22;32;22" dur="2.2s" repeatCount="indefinite" />
                </circle>
                <circle r={20} fill="#fff" stroke="#ef4444" strokeWidth={4} />
                <g transform="translate(-12,-9)" fill="none" stroke="#0b1322" strokeWidth={2} strokeLinejoin="round">
                  <rect x={0} y={1} width={15} height={10} rx={1} />
                  <path d="M15 4.5h4.5l3.5 3.5v3H15z" />
                  <circle cx={4.5} cy={14} r={2.2} fill="#fff" />
                  <circle cx={19} cy={14} r={2.2} fill="#fff" />
                </g>
              </g>
              {tag(view.truck[0], view.truck[1] - 62, badge, "truck")}
            </>
          )}
        </svg>
      )}
    </div>
  );
}
