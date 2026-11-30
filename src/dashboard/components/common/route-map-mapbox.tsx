'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { MapControls } from './openstreet-map/map-controls';
import {
  MAPBOX_DEFAULT_CENTER,
  MAPBOX_TOKEN,
  mapboxRouteColors,
  mapboxStyleConfig,
  mapboxStyleUrl,
  setMapboxStyle,
  useIsDarkMode,
} from '@/dashboard/lib/mapbox';
import {
  ROUTE_COLORS,
  ROUTE_MARKER_CSS,
  createDropMarkerHTML,
  createPickupMarkerHTML,
  createTerminalPinHTML,
  createTollMarkerHTML,
  extractBoundaryPolygons,
  snappedTollStops,
  type RouteMapProps,
  type RoutePoint,
} from './route-map-shared';

type BaseType = 'map' | 'satellite';
const SATELLITE_STYLE = 'mapbox://styles/mapbox/satellite-streets-v12';

/** Source/layer ids owned by this component (removed and redrawn on every update). */
const LAYERS = {
  forward: 'rm-forward',
  return: 'rm-return',
  geofence: 'rm-geofence',
  geofenceLine: 'rm-geofence-line',
  boundary: 'rm-boundary',
  boundaryLine: 'rm-boundary-line',
} as const;

/** Builds a marker element from trusted, static artwork HTML (no user data inside). */
function artworkElement(html: string): HTMLElement {
  const el = document.createElement('div');
  el.innerHTML = html;
  return el;
}

/** Popup bodies are built from DOM nodes: labels and toll names come from user input. */
function textPopup(title: string, body?: string): HTMLElement {
  const root = document.createElement('div');
  root.style.cssText = 'font: 13px/1.4 system-ui, sans-serif; color:#0f172a';
  const strong = document.createElement('strong');
  strong.textContent = title;
  root.appendChild(strong);
  if (body) {
    root.appendChild(document.createElement('br'));
    root.appendChild(document.createTextNode(body));
  }
  return root;
}

function tollPopup(stop: {
  name?: string;
  vendor?: string;
  exit?: string;
  cashRate?: number;
  etcRate?: number;
}): HTMLElement {
  const root = document.createElement('div');
  root.style.cssText =
    'font: 13px/1.4 system-ui, sans-serif; color:#0f172a; width:220px';
  const title = document.createElement('div');
  title.style.cssText = 'font-weight:700;font-size:14px;margin-bottom:6px';
  title.textContent = stop.name || 'Toll';
  root.appendChild(title);
  const meta = (label: string, value: unknown) => {
    if (value == null || value === '') return;
    const row = document.createElement('div');
    row.style.cssText = 'color:#6b7280;font-size:12px';
    row.textContent = `${label}: ${String(value)}`;
    root.appendChild(row);
  };
  meta('Vendor', stop.vendor);
  meta('Exit', stop.exit);
  const rate = (label: string, value: unknown) => {
    const n = Number(value);
    if (value == null || !Number.isFinite(n)) return;
    const row = document.createElement('div');
    row.style.cssText =
      'display:flex;justify-content:space-between;border-top:1px solid #e5e7eb;padding-top:4px;margin-top:4px';
    const k = document.createElement('span');
    k.textContent = label;
    const v = document.createElement('span');
    v.style.cssText = 'font-weight:700;color:#059669';
    v.textContent = `$${n.toFixed(2)}`;
    row.append(k, v);
    root.appendChild(row);
  };
  rate('Cash', stop.cashRate);
  rate('ETC', stop.etcRate);
  return root;
}

/** Geodesic circle as a GeoJSON ring ([lng, lat]), radius in meters. */
function circleRing(
  center: RoutePoint,
  radiusM: number,
  steps = 64,
): [number, number][] {
  const R = 6_371_000;
  const lat1 = (center.latitude * Math.PI) / 180;
  const lng1 = (center.longitude * Math.PI) / 180;
  const d = radiusM / R;
  const ring: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const brg = (2 * Math.PI * i) / steps;
    const lat2 = Math.asin(
      Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(brg),
    );
    const lng2 =
      lng1 +
      Math.atan2(
        Math.sin(brg) * Math.sin(d) * Math.cos(lat1),
        Math.cos(d) - Math.sin(lat1) * Math.sin(lat2),
      );
    ring.push([(lng2 * 180) / Math.PI, (lat2 * 180) / Math.PI]);
  }
  return ring;
}

/** Driving route between two points from the Mapbox Directions API (null on failure). */
async function fetchDrivingRoute(
  from: RoutePoint,
  to: RoutePoint,
  signal: AbortSignal,
): Promise<RoutePoint[] | null> {
  const coords = `${from.longitude},${from.latitude};${to.longitude},${to.latitude}`;
  const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${coords}?geometries=geojson&overview=full&access_token=${encodeURIComponent(MAPBOX_TOKEN)}`;
  const res = await fetch(url, { signal });
  if (!res.ok) return null;
  const body = (await res.json()) as {
    routes?: Array<{ geometry?: { coordinates?: [number, number][] } }>;
  };
  const coordinates = body.routes?.[0]?.geometry?.coordinates;
  return coordinates?.length
    ? coordinates.map(([longitude, latitude]) => ({ latitude, longitude }))
    : null;
}

function line(points: RoutePoint[]): GeoJSON.Feature<GeoJSON.LineString> {
  return {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'LineString',
      coordinates: points.map((p) => [p.longitude, p.latitude]),
    },
  };
}

/**
 * Mapbox GL route map. Same props and behaviour as the Leaflet RouteMap (routes, pickup /
 * drop-off artwork, snapped toll stops, geofence circle, terminal boundary, map/satellite
 * switch, fullscreen) plus an optional live truck marker.
 */
export default function MapboxRouteMap({
  terminalLocation,
  deliveryLocation,
  truckLocation,
  pickupLabel = 'Pickup Location',
  dropoffLabel = 'Drop Location',
  forwardRoute = [],
  returnRoute = [],
  tollStops = [],
  terminalBoundary = null,
  geofenceRadius = 25,
  height = '400px',
  width = '100%',
}: RouteMapProps) {
  const shellRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const appliedStyleRef = useRef<string | null>(null);
  const [styleVersion, setStyleVersion] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [baseType, setBaseType] = useState<BaseType>('map');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const isDark = useIsDarkMode();
  const styleUrl = baseType === 'satellite' ? SATELLITE_STYLE : mapboxStyleUrl(isDark);

  // No stored route but both ends known: draw the Mapbox driving route instead.
  const needsDrivingRoute =
    forwardRoute.length < 2 &&
    returnRoute.length < 2 &&
    !!terminalLocation &&
    !!deliveryLocation;
  const routeKey = needsDrivingRoute
    ? `${terminalLocation.latitude},${terminalLocation.longitude};${deliveryLocation.latitude},${deliveryLocation.longitude}`
    : '';
  const [driving, setDriving] = useState<{ key: string; points: RoutePoint[] } | null>(
    null,
  );
  useEffect(() => {
    if (!routeKey || !terminalLocation || !deliveryLocation) return;
    const controller = new AbortController();
    fetchDrivingRoute(terminalLocation, deliveryLocation, controller.signal)
      .then((points) => {
        if (points) setDriving({ key: routeKey, points });
      })
      .catch(() => {
        // Aborted or offline: the map just shows the two endpoints.
      });
    return () => controller.abort();
    // routeKey captures the endpoints.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);
  const effectiveForward =
    forwardRoute.length > 1
      ? forwardRoute
      : driving && driving.key === routeKey
        ? driving.points
        : forwardRoute;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    mapboxgl.accessToken = MAPBOX_TOKEN;
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: styleUrl,
      config: mapboxStyleConfig(styleUrl),
      center: terminalLocation
        ? [terminalLocation.longitude, terminalLocation.latitude]
        : MAPBOX_DEFAULT_CENTER,
      zoom: terminalLocation ? 10 : 3,
    });
    map.addControl(
      new mapboxgl.NavigationControl({ showCompass: false }),
      'bottom-right',
    );
    map.on('load', () => setIsLoaded(true));
    // Layers live in the style: redraw after every style switch.
    map.on('style.load', () => setStyleVersion((v) => v + 1));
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

  useEffect(() => {
    const onChange = () =>
      setIsFullscreen(document.fullscreenElement === shellRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void shellRef.current?.requestFullscreen?.();
  }, []);

  // Draw everything for the current props.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isLoaded || !map.isStyleLoaded()) return;
    // Satellite keeps the light palette (navy route reads well on imagery).
    const darkPalette = isDark && baseType !== 'satellite';
    const colors = mapboxRouteColors(darkPalette);
    // Self-lit layers only on the Standard (dark) style: there they would otherwise be darkened
    // by the night lighting; on classic styles the property breaks fill rendering.
    const fillLit = darkPalette ? { 'fill-emissive-strength': 1 } : {};
    const lineLit = darkPalette ? { 'line-emissive-strength': 1 } : {};

    for (const id of Object.values(LAYERS)) {
      if (map.getLayer(id)) map.removeLayer(id);
    }
    for (const id of Object.values(LAYERS)) {
      if (map.getSource(id)) map.removeSource(id);
    }
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const bounds = new mapboxgl.LngLatBounds();
    const extend = (lng: number, lat: number) => bounds.extend([lng, lat]);

    // Terminal boundary + geofence first, so routes draw on top.
    const polygons = extractBoundaryPolygons(terminalBoundary);
    if (polygons.length > 0) {
      map.addSource(LAYERS.boundary, {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: polygons.map((ring) => ({
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'Polygon',
              coordinates: [ring.map(([lat, lng]) => [lng, lat])],
            },
          })),
        },
      });
      map.addLayer({
        id: LAYERS.boundary,
        type: 'fill',
        source: LAYERS.boundary,
        paint: {
          ...fillLit,
          'fill-color': ROUTE_COLORS.boundary,
          'fill-opacity': 0.2,
        },
      });
      map.addLayer({
        id: LAYERS.boundaryLine,
        type: 'line',
        source: LAYERS.boundary,
        paint: {
          ...lineLit,
          'line-color': ROUTE_COLORS.boundary,
          'line-width': 2,
        },
      });
    }

    if (geofenceRadius && geofenceRadius > 0 && terminalLocation) {
      map.addSource(LAYERS.geofence, {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'Polygon',
            coordinates: [circleRing(terminalLocation, geofenceRadius * 1609.34)],
          },
        },
      });
      map.addLayer({
        id: LAYERS.geofence,
        type: 'fill',
        source: LAYERS.geofence,
        paint: {
          ...fillLit,
          'fill-color': colors.geofence,
          'fill-opacity': darkPalette ? 0.14 : 0.1,
        },
      });
      map.addLayer({
        id: LAYERS.geofenceLine,
        type: 'line',
        source: LAYERS.geofence,
        paint: {
          ...lineLit,
          'line-color': colors.geofence,
          'line-width': darkPalette ? 1.5 : 2,
          // Dark theme: dashed ring like the mobile app.
          ...(colors.geofenceDashed ? { 'line-dasharray': [3, 3] } : {}),
        },
      });
    }

    const addRoute = (id: string, points: RoutePoint[], color: string) => {
      if (points.length < 2) return;
      map.addSource(id, { type: 'geojson', data: line(points) });
      map.addLayer({
        id,
        type: 'line',
        source: id,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          ...lineLit,
          'line-color': color,
          'line-width': darkPalette ? 4.5 : 4,
          'line-opacity': darkPalette ? 1 : 0.85,
        },
      });
      points.forEach((p) => extend(p.longitude, p.latitude));
    };
    addRoute(LAYERS.forward, effectiveForward, colors.forward);
    addRoute(LAYERS.return, returnRoute, colors.return);

    const addMarker = (
      element: HTMLElement,
      at: RoutePoint | { lat: number; lng: number },
      popup: HTMLElement,
      anchor: 'center' | 'bottom' = 'center',
    ) => {
      const lng = 'longitude' in at ? at.longitude : at.lng;
      const lat = 'latitude' in at ? at.latitude : at.lat;
      extend(lng, lat);
      markersRef.current.push(
        new mapboxgl.Marker({ element, anchor })
          .setLngLat([lng, lat])
          .setPopup(
            new mapboxgl.Popup({ offset: 20, maxWidth: '260px' }).setDOMContent(popup),
          )
          .addTo(map),
      );
    };

    const snapRoute = effectiveForward.length > 1 ? effectiveForward : returnRoute;
    for (const { stop, lat, lng } of snappedTollStops(tollStops, snapRoute)) {
      addMarker(
        artworkElement(createTollMarkerHTML()),
        { lat, lng },
        tollPopup(stop),
        'bottom',
      );
    }
    if (terminalLocation) {
      addMarker(
        artworkElement(
          truckLocation ? createTerminalPinHTML() : createPickupMarkerHTML(),
        ),
        terminalLocation,
        textPopup('Terminal / Pickup', pickupLabel),
      );
    }
    if (deliveryLocation) {
      addMarker(
        artworkElement(createDropMarkerHTML()),
        deliveryLocation,
        textPopup('Drop-off', dropoffLabel),
      );
    }
    if (truckLocation) {
      addMarker(
        artworkElement(createPickupMarkerHTML()),
        truckLocation,
        textPopup('Driver (live)', truckLocation.label),
      );
    }

    if (!bounds.isEmpty()) {
      try {
        // Extra right padding keeps pins clear of the map-type / fullscreen buttons.
        map.fitBounds(bounds, {
          padding: { top: 50, bottom: 50, left: 50, right: 90 },
          maxZoom: 14,
          duration: 0,
        });
      } catch {
        // Degenerate bounds: keep the current view.
      }
    }
  }, [
    isLoaded,
    styleVersion,
    isDark,
    baseType,
    terminalLocation,
    deliveryLocation,
    truckLocation,
    pickupLabel,
    dropoffLabel,
    effectiveForward,
    returnRoute,
    tollStops,
    terminalBoundary,
    geofenceRadius,
  ]);

  return (
    <>
      <style>{ROUTE_MARKER_CSS}</style>
      <div
        ref={shellRef}
        style={{
          height,
          width,
          borderRadius: '0.5rem',
          overflow: 'hidden',
          position: 'relative',
          border: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--surface)',
        }}
      >
        {/* mapbox-gl.css forces position:relative on this node; it fills the shell. */}
        <div ref={containerRef} style={{ flex: 1, minHeight: 0, width: '100%' }} />
        {isLoaded ? (
          <MapControls
            mapType={baseType}
            onMapTypeChange={setBaseType}
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
          />
        ) : null}
      </div>
    </>
  );
}
