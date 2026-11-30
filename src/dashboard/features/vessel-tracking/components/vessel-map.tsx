'use client';

import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import {
  MAPBOX_TOKEN,
  mapboxStyleConfig,
  mapboxStyleUrl,
  setMapboxStyle,
  useIsDarkMode,
} from '@/dashboard/lib/mapbox';
import type { TrackedVessel } from '../api/vessel-tracking.api';

const LIVE = '#22c55e';
const STALE = '#94a3b8';
const SELECTED = '#0ea5e9';
const TRACK_SOURCE = 'vessel-track';
const TRACK_LAYER = 'vessel-track-line';

/** Geofence drawn around the selected vessel: 25 statute miles. */
export const VESSEL_GEOFENCE_MILES = 25;
const GEOFENCE_SOURCE = 'vessel-geofence';
const GEOFENCE_METERS = VESSEL_GEOFENCE_MILES * 1609.344;

/** A circle of `meters` around a point, as a GeoJSON polygon (64 points). */
function circlePolygon(lng: number, lat: number, meters: number): GeoJSON.Feature {
  const kmLat = 110.574;
  const kmLng = 111.32 * Math.cos((lat * Math.PI) / 180);
  const r = meters / 1000;
  const ring = Array.from({ length: 65 }, (_, i) => {
    const a = (i / 64) * Math.PI * 2;
    return [lng + (r * Math.cos(a)) / kmLng, lat + (r * Math.sin(a)) / kmLat];
  });
  return {
    type: 'Feature',
    properties: {},
    geometry: { type: 'Polygon', coordinates: [ring] },
  };
}

/**
 * Top-down cargo ship (bow up): pointed bow, hull, container rows and the bridge at the stern.
 * Rotated to the vessel's heading (or course over ground); bow up when neither is reported.
 */
function shipSvg(color: string, angle: number): string {
  return `<svg viewBox="0 0 20 48" width="100%" height="100%" style="transform:rotate(${angle}deg);filter:drop-shadow(0 1px 2px rgba(0,0,0,.55))">
  <path d="M10 1 C13.6 6 15.5 11 15.6 16.5 L15.6 43 Q15.6 46.6 12.4 46.6 L7.6 46.6 Q4.4 46.6 4.4 43 L4.4 16.5 C4.5 11 6.4 6 10 1 Z" fill="${color}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/>
  <g fill="#fff" fill-opacity=".38">
    <rect x="6.4" y="14" width="7.2" height="4.2" rx=".6"/><rect x="6.4" y="19.6" width="7.2" height="4.2" rx=".6"/>
    <rect x="6.4" y="25.2" width="7.2" height="4.2" rx=".6"/><rect x="6.4" y="30.8" width="7.2" height="4.2" rx=".6"/>
  </g>
  <rect x="5.8" y="37.2" width="8.4" height="5.6" rx="1" fill="#fff"/>
  <rect x="7.2" y="38.4" width="5.6" height="1.4" rx=".4" fill="${color}"/>
</svg>`;
}

/** Ship marker, coloured by status (selected / live / stale), turned to the vessel's heading. */
function shipMarker(vessel: TrackedVessel, selected: boolean): HTMLDivElement {
  const color = selected ? SELECTED : vessel.live ? LIVE : STALE;
  const el = document.createElement('div');
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', vessel.name);
  const w = selected ? 20 : 15;
  el.style.cssText = `width:${w}px;height:${w * 2.4}px;cursor:pointer;`;
  // AIS heading 511 = not available (the API sends null); fall back to course over ground.
  el.innerHTML = shipSvg(color, vessel.heading ?? vessel.course ?? 0);
  return el;
}

/**
 * Every vessel with a position as a ship marker; the selected vessel's recent track as a line.
 * Fits to all vessels once, then follows the selection.
 */
export default function VesselMap({
  vessels,
  selectedId,
  track,
  onSelect,
}: {
  vessels: TrackedVessel[];
  selectedId: string | null;
  track: Array<{ latitude: number; longitude: number }>;
  onSelect: (id: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const appliedStyleRef = useRef<string | null>(null);
  const fittedRef = useRef(false);
  const focusedRef = useRef<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const styleUrl = mapboxStyleUrl(useIsDarkMode());

  useEffect(() => {
    if (!MAPBOX_TOKEN || !containerRef.current || mapRef.current) return;
    mapboxgl.accessToken = MAPBOX_TOKEN;
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: styleUrl,
      config: mapboxStyleConfig(styleUrl),
      center: [-140, 25],
      zoom: 1.6,
    });
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(new mapboxgl.FullscreenControl(), 'top-right');
    map.on('load', () => setIsLoaded(true));
    appliedStyleRef.current = styleUrl;
    mapRef.current = map;
    const resize = new ResizeObserver(() => map.resize());
    resize.observe(containerRef.current);
    return () => {
      resize.disconnect();
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
      setIsLoaded(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isLoaded || appliedStyleRef.current === styleUrl) return;
    appliedStyleRef.current = styleUrl;
    setMapboxStyle(map, styleUrl);
  }, [styleUrl, isLoaded]);

  // Ship markers.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isLoaded) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    const bounds = new mapboxgl.LngLatBounds();
    for (const vessel of vessels) {
      if (vessel.latitude === null || vessel.longitude === null) continue;
      const lngLat: [number, number] = [vessel.longitude, vessel.latitude];
      bounds.extend(lngLat);
      const el = shipMarker(vessel, vessel.id === selectedId);
      el.addEventListener('click', () => onSelect(vessel.id));
      markersRef.current.push(
        new mapboxgl.Marker({ element: el, rotationAlignment: 'map' })
          .setLngLat(lngLat)
          .setPopup(
            new mapboxgl.Popup({ offset: 14, closeButton: false }).setText(vessel.name),
          )
          .addTo(map),
      );
    }
    if (!fittedRef.current && !bounds.isEmpty()) {
      fittedRef.current = true;
      map.fitBounds(bounds, { padding: 60, maxZoom: 7, duration: 0 });
    }
  }, [vessels, selectedId, isLoaded, onSelect]);

  // Selected vessel: fly to it once per selection, draw its track.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isLoaded) return;
    const draw = () => {
      const data: GeoJSON.Feature = {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: track.map((p) => [p.longitude, p.latitude]),
        },
      };
      const source = map.getSource(TRACK_SOURCE) as mapboxgl.GeoJSONSource | undefined;
      if (source) source.setData(data);
      else {
        map.addSource(TRACK_SOURCE, { type: 'geojson', data });
        // `slot: 'top'` keeps the route above Mapbox Standard's water and land layers.
        map.addLayer({
          id: TRACK_LAYER,
          type: 'line',
          source: TRACK_SOURCE,
          slot: 'top',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': SELECTED,
            'line-width': 4,
            'line-opacity': 0.95,
            // Standard's night light preset darkens layers that are not self-lit.
            'line-emissive-strength': 1,
          },
        });
      }
    };
    if (map.isStyleLoaded()) draw();
    else map.once('style.load', draw);

    const selected = vessels.find((v) => v.id === selectedId);

    // 25-mile geofence around the selected vessel.
    const drawFence = () => {
      const fence: GeoJSON.FeatureCollection = {
        type: 'FeatureCollection',
        features:
          selected && selected.latitude !== null && selected.longitude !== null
            ? [circlePolygon(selected.longitude, selected.latitude, GEOFENCE_METERS)]
            : [],
      };
      const src = map.getSource(GEOFENCE_SOURCE) as mapboxgl.GeoJSONSource | undefined;
      if (src) src.setData(fence);
      else {
        map.addSource(GEOFENCE_SOURCE, { type: 'geojson', data: fence });
        map.addLayer({
          id: `${GEOFENCE_SOURCE}-fill`,
          type: 'fill',
          source: GEOFENCE_SOURCE,
          slot: 'top',
          paint: {
            'fill-color': SELECTED,
            'fill-opacity': 0.08,
            'fill-emissive-strength': 1,
          },
        });
        map.addLayer({
          id: `${GEOFENCE_SOURCE}-line`,
          type: 'line',
          source: GEOFENCE_SOURCE,
          slot: 'top',
          paint: {
            'line-color': SELECTED,
            'line-width': 2,
            'line-dasharray': [2, 2],
            'line-opacity': 0.9,
            'line-emissive-strength': 1,
          },
        });
      }
    };
    // `style.load` may already have fired while tiles still load; `idle` always comes.
    if (map.isStyleLoaded()) drawFence();
    else map.once('idle', drawFence);
    if (
      selected &&
      selected.latitude !== null &&
      selected.longitude !== null &&
      focusedRef.current !== selected.id
    ) {
      focusedRef.current = selected.id;
      map.flyTo({
        center: [selected.longitude, selected.latitude],
        zoom: 8,
        duration: 900,
      });
    }
  }, [track, vessels, selectedId, isLoaded, styleUrl]);

  if (!MAPBOX_TOKEN) {
    return (
      <div className="flex h-full items-center justify-center rounded-xl bg-[var(--muted)] p-6 text-center text-sm text-[var(--muted-foreground)]">
        Set NEXT_PUBLIC_MAPBOX_TOKEN to show the vessel map.
      </div>
    );
  }
  return (
    <div ref={containerRef} className="h-full w-full overflow-hidden rounded-xl" />
  );
}
