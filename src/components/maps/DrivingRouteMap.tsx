"use client";
// Real Mapbox road map, like the dashboard's route map (components/common/route-map-mapbox.tsx):
// night style, the driving route from Mapbox Directions in red, a dashed 25 mi geofence ring at
// the terminal, pickup and drop-off pins, and the truck where the container is now.
import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import {
  MAPBOX_STYLE, MAPBOX_STYLE_CONFIG, MAPBOX_TOKEN, ROUTE_RED, circleRing, drivingRoute, labelElement,
  pinElement, splitAt, vehicleElement, type LngLat,
} from "./mapbox";

const IDS = ["dg-geofence", "dg-geofence-line", "dg-todo", "dg-done"] as const;

export default function DrivingRouteMap({
  from,
  to,
  fallbackRoute,
  progress = 0,
  showTruck = false,
  fromLabel,
  toLabel,
  truckLabel,
  geofenceMiles = 25,
}: {
  from: LngLat;
  to: LngLat;
  /** Used when Mapbox Directions is unavailable. */
  fallbackRoute: LngLat[];
  progress?: number;
  showTruck?: boolean;
  fromLabel: string;
  toLabel: string;
  truckLabel?: string;
  geofenceMiles?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<mapboxgl.Marker[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [road, setRoad] = useState<LngLat[] | null>(null);

  // Create the map once.
  useEffect(() => {
    if (!box.current || mapRef.current) return;
    mapboxgl.accessToken = MAPBOX_TOKEN;
    const map = new mapboxgl.Map({
      container: box.current,
      style: MAPBOX_STYLE,
      config: MAPBOX_STYLE_CONFIG,
      center: from,
      zoom: 8,
      attributionControl: true,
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Real road route for these two ends.
  const key = `${from.join(",")};${to.join(",")}`;
  useEffect(() => {
    const ctrl = new AbortController();
    setRoad(null);
    void drivingRoute([from, to], ctrl.signal).then((line) => {
      if (!ctrl.signal.aborted) setRoad(line);
    });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const fbKey = fallbackRoute.map((p) => p.join(",")).join(";");

  // Draw route, geofence and markers.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;
    const line = road ?? fallbackRoute;
    const { at, done, todo } = splitAt(line, showTruck ? progress : 0);

    for (const id of IDS) if (map.getLayer(id)) map.removeLayer(id);
    for (const id of ["dg-geofence", "dg-todo", "dg-done"]) if (map.getSource(id)) map.removeSource(id);
    markers.current.forEach((m) => m.remove());
    markers.current = [];

    const lit = { "line-emissive-strength": 1 };
    map.addSource("dg-geofence", {
      type: "geojson",
      data: { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [circleRing(from, geofenceMiles * 1609.34)] } },
    });
    map.addLayer({ id: "dg-geofence", type: "fill", source: "dg-geofence", paint: { "fill-emissive-strength": 1, "fill-color": ROUTE_RED, "fill-opacity": 0.12 } });
    map.addLayer({ id: "dg-geofence-line", type: "line", source: "dg-geofence", paint: { ...lit, "line-color": ROUTE_RED, "line-width": 1.5, "line-dasharray": [3, 3] } });

    const addLine = (id: string, coords: LngLat[], paint: Record<string, unknown>) => {
      if (coords.length < 2) return;
      map.addSource(id, { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords } } });
      map.addLayer({ id, type: "line", source: id, layout: { "line-join": "round", "line-cap": "round" }, paint: { ...lit, ...paint } } as mapboxgl.LayerSpecification);
    };
    if (showTruck) {
      addLine("dg-todo", todo, { "line-color": "#7cc6ff", "line-width": 4, "line-opacity": 0.9 });
      addLine("dg-done", done, { "line-color": ROUTE_RED, "line-width": 4.5 });
    } else {
      addLine("dg-done", line, { "line-color": ROUTE_RED, "line-width": 4.5 });
    }

    const add = (el: HTMLElement, lngLat: LngLat, anchor: mapboxgl.Anchor = "center", offset: [number, number] = [0, 0]) =>
      markers.current.push(new mapboxgl.Marker({ element: el, anchor, offset }).setLngLat(lngLat).addTo(map));
    add(pinElement("pickup", fromLabel), from);
    add(labelElement(fromLabel), from, "top", [0, 16]);
    add(pinElement("drop", toLabel), to);
    add(labelElement(toLabel), to, "top", [0, 16]);
    if (showTruck) {
      add(vehicleElement("truck", truckLabel ?? "Truck"), at);
      if (truckLabel) add(labelElement(truckLabel), at, "left", [32, 0]);
    }

    const bounds = new mapboxgl.LngLatBounds(from, from);
    line.forEach((p) => bounds.extend(p));
    map.fitBounds(bounds, { padding: { top: 70, bottom: 70, left: 70, right: 90 }, maxZoom: 12, duration: 600 });
    // Keyed on values (not array identity) so a re-render with equal points does not redraw.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, road, key, fbKey, progress, showTruck, fromLabel, toLabel, truckLabel, geofenceMiles]);

  return (
    <>
      <style>{"@keyframes dgPulse{0%,100%{transform:scale(.9)}50%{transform:scale(1.15)}}"}</style>
      <div ref={box} className="h-full w-full" />
    </>
  );
}
