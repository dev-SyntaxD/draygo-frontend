"use client";
// Real Mapbox map for a vessel, like the dashboard's vessel map (features/vessel-tracking/
// components/vessel-map.tsx): night globe, the sailed track solid, the route ahead dashed,
// the ports and the ship.
import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { geoInterpolate } from "d3-geo";
import { MAPBOX_STYLE, MAPBOX_STYLE_CONFIG, MAPBOX_TOKEN, labelElement, pinElement, vehicleElement, type LngLat } from "./mapbox";

const BLUE = "#3b82f6";

/** Great-circle points between two ports (sea route approximation), unwrapped across 180°. */
function arc(a: LngLat, b: LngLat, from: number, to: number, n = 64): LngLat[] {
  const f = geoInterpolate(a, b);
  const pts: LngLat[] = [];
  for (let i = 0; i <= n; i++) pts.push(f(from + ((to - from) * i) / n) as LngLat);
  for (let i = 1; i < pts.length; i++) {
    // Keep the line continuous over the antimeridian (Mapbox draws longitudes beyond ±180).
    while (pts[i][0] - pts[i - 1][0] > 180) pts[i][0] -= 360;
    while (pts[i][0] - pts[i - 1][0] < -180) pts[i][0] += 360;
  }
  return pts;
}

export default function VesselRouteMap({
  from,
  to,
  progress,
  fromLabel,
  toLabel,
  shipLabel,
}: {
  from: LngLat;
  to: LngLat;
  progress: number;
  fromLabel: string;
  toLabel: string;
  shipLabel: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<mapboxgl.Marker[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!box.current || mapRef.current) return;
    mapboxgl.accessToken = MAPBOX_TOKEN;
    const map = new mapboxgl.Map({
      container: box.current,
      style: MAPBOX_STYLE,
      config: MAPBOX_STYLE_CONFIG,
      projection: "globe",
      center: [-150, 30],
      zoom: 1.5,
    } as mapboxgl.MapOptions);
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "bottom-right");
    map.addControl(new mapboxgl.FullscreenControl(), "top-right");
    map.on("load", () => setLoaded(true));
    mapRef.current = map;
    const ro = new ResizeObserver(() => map.resize());
    ro.observe(box.current);
    return () => {
      ro.disconnect();
      markers.current.forEach((m) => m.remove());
      markers.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, []);

  const key = `${from.join(",")};${to.join(",")};${progress}`;
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;
    for (const id of ["dg-ahead", "dg-sailed"]) {
      if (map.getLayer(id)) map.removeLayer(id);
      if (map.getSource(id)) map.removeSource(id);
    }
    markers.current.forEach((m) => m.remove());
    markers.current = [];

    const sailed = arc(from, to, 0, progress);
    const ahead = arc(from, to, progress, 1);
    // Start the "ahead" line where the sailed one ends (same longitude wrap).
    const shift = sailed[sailed.length - 1][0] - ahead[0][0];
    const aheadAligned = ahead.map(([x, y]) => [x + shift, y] as LngLat);
    const ship = sailed[sailed.length - 1];

    const add = (id: string, coords: LngLat[], paint: Record<string, unknown>) => {
      map.addSource(id, { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords } } });
      map.addLayer({ id, type: "line", source: id, layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-emissive-strength": 1, ...paint } } as mapboxgl.LayerSpecification);
    };
    add("dg-ahead", aheadAligned, { "line-color": "#7cc6ff", "line-width": 2.5, "line-dasharray": [1, 2.5], "line-opacity": 0.9 });
    add("dg-sailed", sailed, { "line-color": BLUE, "line-width": 4, "line-opacity": 0.95 });

    const put = (el: HTMLElement, at: LngLat, anchor: mapboxgl.Anchor = "center", offset: [number, number] = [0, 0]) =>
      markers.current.push(new mapboxgl.Marker({ element: el, anchor, offset }).setLngLat(at).addTo(map));
    put(pinElement("pickup", fromLabel), sailed[0]);
    put(labelElement(fromLabel), sailed[0], "top", [0, 16]);
    const end = aheadAligned[aheadAligned.length - 1];
    put(pinElement("drop", toLabel), end);
    put(labelElement(toLabel), end, "top", [0, 16]);
    put(vehicleElement("ship", shipLabel), ship);
    put(labelElement(shipLabel), ship, "left", [32, 0]);

    // Globe view centred on the ship, like the app (zoom out far enough to see both ports).
    map.flyTo({ center: [ship[0] + 15, ship[1] + 6], zoom: 1.7, duration: 900 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, key, fromLabel, toLabel, shipLabel]);

  return (
    <>
      <style>{"@keyframes dgPulse{0%,100%{transform:scale(.9)}50%{transform:scale(1.15)}}"}</style>
      <div ref={box} className="h-full w-full" />
    </>
  );
}
