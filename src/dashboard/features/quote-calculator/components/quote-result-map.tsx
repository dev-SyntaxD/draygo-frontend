'use client';

// The priced quote's map, like the DrayageRate estimate map (drayagerate-service
// apps/web/src/components/estimate/RouteMap.tsx): dark CARTO basemap (Leaflet), the routed lane
// with a navy casing, A (terminal) / B (delivery) pins with halos, toll plazas as "T" markers
// (tap for rates), a route chip at the top and a toll-plaza chip at the bottom. Draygo colours:
// A and the route in red, B in blue (as on the result card).
import { useEffect, useMemo, useRef } from 'react';
import type * as Leaflet from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { asset } from '@/lib/site';
import {
  ROUTE_MARKER_CSS,
  createDropMarkerHTML,
  createPickupMarkerHTML,
} from '@/dashboard/components/common/route-map-shared';

type LatLng = { lat: number; lng: number };
export type ResultTollStop = {
  name: string;
  lat: number;
  lng: number;
  cash: number;
  transponder: number;
};

const RED = '#fc0b05';
const BLUE = '#2563eb';
const NAVY = '#0b1020';

// Dark basemap; CARTO needs a key (the public browser key the Draygo dashboard ships).
const CARTO_KEY =
  process.env.NEXT_PUBLIC_CARTO_API_KEY || 'cb1_29vb_1_56870de4623fffdc263c8bac';
const TILE_URL = `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png?key=${CARTO_KEY}`;
/** Never zoom past street level when fitting a lane, even for very short routes. */
const FIT_MAX_ZOOM = 14;
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

const escapeHtml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

/**
 * The toll marker the Mapbox route map uses (public/assets/icons/toll.svg: red pin with a "T"),
 * same 70px height, its tip on the plaza (the SVG is 58×54 with the tip at 29, 41.4).
 */
function tollIcon(L: typeof Leaflet) {
  return L.icon({
    iconUrl: asset('/assets/icons/toll.svg'),
    iconSize: [75, 70],
    iconAnchor: [37.5, 53.7],
    popupAnchor: [0, -44],
  });
}

export default function QuoteResultMap({
  from,
  to,
  route,
  tollStops = [],
  fromLabel,
  toLabel,
}: {
  from: LatLng;
  to: LatLng;
  /** [lat, lng] pairs; empty draws a dashed direct line. */
  route: [number, number][];
  tollStops?: ResultTollStop[];
  fromLabel: string;
  toLabel: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  // Plazas are listed once per direction on a round trip; show each location once.
  const plazas = useMemo(() => {
    const seen = new Set<string>();
    return tollStops.filter((t) => {
      const key = `${t.name}|${t.lat.toFixed(4)}|${t.lng.toFixed(4)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [tollStops]);
  const { lat: fromLat, lng: fromLng } = from;
  const { lat: toLat, lng: toLng } = to;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let map: Leaflet.Map | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let disposed = false;

    void (async () => {
      // Leaflet touches `window` on import, so it is loaded only in the browser.
      const L = (await import('leaflet')).default;
      if (disposed) return;

      map = L.map(el, {
        zoomControl: false,
        attributionControl: true,
        scrollWheelZoom: true,
      });
      L.control.zoom({ position: 'topright' }).addTo(map);
      L.tileLayer(TILE_URL, {
        attribution: TILE_ATTRIBUTION,
        subdomains: 'abcd',
        maxZoom: 20,
      }).addTo(map);

      for (const [lat, lng, color] of [
        [fromLat, fromLng, RED],
        [toLat, toLng, BLUE],
      ] as const) {
        L.circle([lat, lng], {
          radius: 1200,
          color,
          weight: 1,
          fillColor: color,
          fillOpacity: 0.22,
        }).addTo(map);
      }

      const path: [number, number][] =
        route.length > 1
          ? route
          : [
              [fromLat, fromLng],
              [toLat, toLng],
            ];
      // Navy casing under the bright route line keeps it legible on dark tiles.
      L.polyline(path, { color: NAVY, weight: 9, opacity: 0.9 }).addTo(map);
      const line = L.polyline(path, {
        color: RED,
        weight: 5,
        opacity: 1,
        dashArray: route.length > 1 ? undefined : '8 10',
      }).addTo(map);

      for (const stop of plazas) {
        L.marker([stop.lat, stop.lng], { icon: tollIcon(L), title: stop.name })
          .bindPopup(
            `<strong>${escapeHtml(stop.name)}</strong><br/>Cash $${stop.cash.toFixed(2)} · Transponder $${stop.transponder.toFixed(2)}`,
          )
          .addTo(map);
      }

      // The previous map's markers: truck at the terminal, warehouse at the drop-off (48px,
      // centred, pulsing halo), with the same popups.
      const artwork = (html: string) =>
        L.divIcon({
          className: '',
          html,
          iconSize: [40, 40],
          iconAnchor: [20, 20],
          popupAnchor: [0, -22],
        });
      L.marker([fromLat, fromLng], {
        icon: artwork(createPickupMarkerHTML()),
        title: fromLabel,
      })
        .bindPopup(`<strong>Terminal / Pickup</strong><br/>${escapeHtml(fromLabel)}`)
        .addTo(map);
      L.marker([toLat, toLng], {
        icon: artwork(createDropMarkerHTML()),
        title: toLabel,
      })
        .bindPopup(`<strong>Drop-off</strong><br/>${escapeHtml(toLabel)}`)
        .addTo(map);

      const bounds = line.getBounds().extend([fromLat, fromLng]).extend([toLat, toLng]);
      const fit = () => {
        if (!map) return;
        map.invalidateSize();
        // A 0×0 container makes Leaflet pick max zoom; wait until the layout has a real size.
        if (el.clientWidth === 0 || el.clientHeight === 0) return;
        map.fitBounds(bounds, { padding: [60, 60], maxZoom: FIT_MAX_ZOOM });
      };
      fit();
      let lastSize = '';
      resizeObserver = new ResizeObserver(() => {
        const size = `${el.clientWidth}x${el.clientHeight}`;
        if (size === lastSize) return;
        lastSize = size;
        fit();
      });
      resizeObserver.observe(el);
    })();

    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      map?.remove();
    };
  }, [fromLat, fromLng, toLat, toLng, route, plazas, fromLabel, toLabel]);

  return (
    <div className="absolute inset-0">
      <style>{ROUTE_MARKER_CSS}</style>
      <div ref={containerRef} className="h-full w-full bg-[#0b1020]" />

      <div className="pointer-events-none absolute top-3 left-3 z-[500] flex max-w-[calc(100%-5rem)] items-center gap-2 rounded-lg border border-white/10 bg-[#0b1020]/90 px-2.5 py-2 text-xs shadow-lg backdrop-blur">
        <span
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black text-white"
          style={{ background: RED }}
        >
          A
        </span>
        <span className="min-w-0 truncate font-semibold text-white">{fromLabel}</span>
        <span className="shrink-0 text-white/35">→</span>
        <span
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black text-white"
          style={{ background: BLUE }}
        >
          B
        </span>
        <span className="min-w-0 truncate font-semibold text-white">{toLabel}</span>
      </div>

      {plazas.length ? (
        <div className="pointer-events-none absolute bottom-7 left-3 z-[500] inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#0b1020]/90 px-2.5 py-1.5 text-[11px] font-semibold text-white/75 backdrop-blur">
          <span
            className="flex h-4 w-4 items-center justify-center rounded-sm text-[9px] font-black text-white"
            style={{ background: RED }}
          >
            T
          </span>
          {plazas.length} toll plaza{plazas.length === 1 ? '' : 's'} · tap for rates
        </div>
      ) : null}
    </div>
  );
}
