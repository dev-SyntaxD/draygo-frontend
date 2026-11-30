'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef } from 'react';
import { MAPBOX_TOKEN } from '@/dashboard/lib/mapbox';
import { useMapShell } from './openstreet-map/use-map-shell';
import {
  ROUTE_MARKER_CSS,
  closestPointOnRoute,
  createDropMarkerHTML,
  createPickupMarkerHTML,
  createTerminalPinHTML,
  createTollMarkerHTML,
  extractBoundaryPolygons,
  toFiniteCoord,
  type RouteMapProps,
} from './route-map-shared';

export type { RouteMapProps, RoutePoint, TollStop } from './route-map-shared';

/** Mapbox GL in its own chunk (~1 MB), loaded only when a token is configured. */
const MapboxRouteMap = dynamic(() => import('./route-map-mapbox'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-40 items-center justify-center rounded-lg bg-[var(--muted)] text-sm text-[var(--muted-foreground)]">
      Loading map…
    </div>
  ),
});

/**
 * Route map used across Carrier, Shipper, Broker and Dispatcher screens (load board, job
 * view / form / tracking, quote calculator, driver express). Mapbox when
 * NEXT_PUBLIC_MAPBOX_TOKEN is set; otherwise the Leaflet / OpenStreetMap fallback.
 */
export function RouteMap(props: RouteMapProps) {
  if (MAPBOX_TOKEN) {
    const { height = '400px', width = '100%' } = props;
    return (
      <div style={{ height, width }}>
        <MapboxRouteMap {...props} height="100%" width="100%" />
      </div>
    );
  }
  return <LeafletRouteMap {...props} />;
}

interface MapObject {
  remove(): void;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const MapControls = dynamic(
  () => import('./openstreet-map/map-controls').then((mod) => mod.MapControls),
  { ssr: false },
);

/** Leaflet / OpenStreetMap route map: the fallback when no Mapbox token is configured. */
function LeafletRouteMap({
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
  const polylineRefsRef = useRef<MapObject[]>([]);
  const markerRefsRef = useRef<MapObject[]>([]);
  const boundaryLayersRef = useRef<MapObject[]>([]);
  const geofenceCircleRef = useRef<MapObject | null>(null);

  const {
    shellRef,
    containerRef: mapContainerRef,
    mapRef,
    status,
    errorMessage,
    mapType,
    setBaseMapType,
    isFullscreen,
    toggleFullscreen,
  } = useMapShell({
    defaultCenter: { lat: 40.2989, lng: -74.584 },
    defaultZoom: 11,
  });

  useEffect(() => {
    if (status !== 'ready' || !mapRef.current) return;

    let cancelled = false;

    async function drawMapElements() {
      const L = await import('leaflet');

      if (cancelled || !mapRef.current) return;

      // Clear existing
      polylineRefsRef.current.forEach((p) => {
        try {
          p.remove();
        } catch (_e) {
          // Ignore
        }
      });
      markerRefsRef.current.forEach((m) => {
        try {
          m.remove();
        } catch (_e) {
          // Ignore
        }
      });
      polylineRefsRef.current = [];
      markerRefsRef.current = [];

      const snapRoute = forwardRoute.length > 1 ? forwardRoute : returnRoute;

      if (geofenceCircleRef.current) {
        try {
          geofenceCircleRef.current.remove();
        } catch (_e) {
          // Ignore
        }
        geofenceCircleRef.current = null;
      }

      // Draw forward route
      if (forwardRoute.length > 1 && mapRef.current) {
        const points = forwardRoute.map(
          (p) => [p.latitude, p.longitude] as [number, number],
        );
        const pl = L.polyline(points, {
          color: '#00113f',
          weight: 3,
          opacity: 0.8,
        }).addTo(mapRef.current);
        polylineRefsRef.current.push(pl);
      }

      // Draw return route
      if (returnRoute.length > 1 && mapRef.current) {
        const points = returnRoute.map(
          (p) => [p.latitude, p.longitude] as [number, number],
        );
        const pl = L.polyline(points, {
          color: '#dc143c',
          weight: 3,
          opacity: 0.8,
        }).addTo(mapRef.current);
        polylineRefsRef.current.push(pl);
      }

      // Draw terminal/pickup marker
      if (terminalLocation && mapRef.current) {
        const m = L.marker([terminalLocation.latitude, terminalLocation.longitude], {
          icon: truckLocation
            ? L.divIcon({
                className: '',
                html: createTerminalPinHTML(),
                iconSize: [18, 18],
                iconAnchor: [9, 9],
              })
            : L.divIcon({
                className: '',
                html: createPickupMarkerHTML(),
                iconSize: [48, 48],
                iconAnchor: [24, 24],
              }),
          zIndexOffset: 1000,
        })
          .bindPopup(
            `<strong>Terminal / Pickup</strong><br/>${escapeHtml(pickupLabel)}`,
          )
          .addTo(mapRef.current);
        markerRefsRef.current.push(m);
      }

      // Live driver position: the truck artwork
      if (truckLocation && mapRef.current) {
        const m = L.marker([truckLocation.latitude, truckLocation.longitude], {
          icon: L.divIcon({
            className: '',
            html: createPickupMarkerHTML(),
            iconSize: [48, 48],
            iconAnchor: [24, 24],
          }),
          zIndexOffset: 2000,
        })
          .bindPopup(
            `<strong>Driver (live)</strong><br/>${escapeHtml(truckLocation.label ?? '')}`,
          )
          .addTo(mapRef.current);
        markerRefsRef.current.push(m);
      }

      // Draw delivery/dropoff marker
      if (deliveryLocation && mapRef.current) {
        const m = L.marker([deliveryLocation.latitude, deliveryLocation.longitude], {
          icon: L.divIcon({
            className: '',
            html: createDropMarkerHTML(),
            iconSize: [48, 48],
            iconAnchor: [24, 24],
          }),
          zIndexOffset: 1000,
        })
          .bindPopup(`<strong>Drop-off</strong><br/>${escapeHtml(dropoffLabel)}`)
          .addTo(mapRef.current);
        markerRefsRef.current.push(m);
      }

      // Draw toll stops snapped onto the road polyline (Laravel getClosestPointOnRoute)
      if (tollStops.length > 0 && mapRef.current) {
        tollStops.forEach((stop) => {
          const lat = toFiniteCoord(stop.latitude);
          const lng = toFiniteCoord(stop.longitude);
          if (
            lat === null ||
            lng === null ||
            (lat === 0 && lng === 0) ||
            !mapRef.current
          ) {
            return;
          }

          const snapped = closestPointOnRoute(lat, lng, snapRoute);
          const tm = L.marker([snapped.lat, snapped.lng], {
            icon: L.divIcon({
              className: '',
              html: createTollMarkerHTML(),
              iconSize: [22, 30],
              iconAnchor: [11, 30],
            }),
            zIndexOffset: 1200,
          });

          const popupContent = `
            <div style="font-family: Arial, sans-serif; font-size: 13px; width: 220px;">
              <div style="font-weight: bold; font-size: 14px; margin-bottom: 8px;">${escapeHtml(stop.name || 'Toll')}</div>
              ${stop.vendor ? `<div style="color: #6b7280; font-size: 12px; margin-bottom: 4px;">Vendor: ${escapeHtml(String(stop.vendor))}</div>` : ''}
              ${stop.exit ? `<div style="color: #6b7280; font-size: 12px; margin-bottom: 8px;">Exit: ${escapeHtml(String(stop.exit))}</div>` : ''}
              <div style="border-top: 1px solid #e5e7eb; padding-top: 8px;">
              ${
                stop.cashRate != null && Number.isFinite(Number(stop.cashRate))
                  ? `<div style="display: flex; justify-content: space-between; margin-bottom: 4px;"><span>Cash:</span><span style="font-weight: bold; color: #059669;">$${Number(stop.cashRate).toFixed(2)}</span></div>`
                  : ''
              }
              ${
                stop.etcRate != null && Number.isFinite(Number(stop.etcRate))
                  ? `<div style="display: flex; justify-content: space-between;"><span>ETC:</span><span style="font-weight: bold; color: #059669;">$${Number(stop.etcRate).toFixed(2)}</span></div>`
                  : ''
              }
              </div>
            </div>
          `;

          tm.bindPopup(popupContent, { maxWidth: 250 }).addTo(mapRef.current);
          markerRefsRef.current.push(tm);
        });
      }

      // Draw geofence circle
      if (geofenceRadius && geofenceRadius > 0 && terminalLocation && mapRef.current) {
        const radiusInMeters = geofenceRadius * 1609.34;
        const circle = L.circle(
          [terminalLocation.latitude, terminalLocation.longitude],
          {
            radius: radiusInMeters,
            color: '#16a34a',
            weight: 2,
            opacity: 1,
            fillOpacity: 0.1,
            fillColor: '#16a34a',
          },
        ).addTo(mapRef.current);
        geofenceCircleRef.current = circle;
      }

      // Draw terminal boundary
      if (
        terminalBoundary &&
        Array.isArray(terminalBoundary) &&
        terminalBoundary.length > 0
      ) {
        const polygons = extractBoundaryPolygons(terminalBoundary);

        polygons.forEach((coords) => {
          if (mapRef.current) {
            const polygon = L.polygon(coords, {
              color: '#00113F',
              weight: 2,
              opacity: 1,
              fillOpacity: 0.2,
            }).addTo(mapRef.current);
            boundaryLayersRef.current.push(polygon);
          }
        });
      }

      // Fit bounds
      if (mapRef.current) {
        const allPoints: [number, number][] = [];
        if (terminalLocation)
          allPoints.push([terminalLocation.latitude, terminalLocation.longitude]);
        if (truckLocation)
          allPoints.push([truckLocation.latitude, truckLocation.longitude]);
        if (deliveryLocation)
          allPoints.push([deliveryLocation.latitude, deliveryLocation.longitude]);
        if (forwardRoute.length > 0) {
          forwardRoute.forEach((p) => allPoints.push([p.latitude, p.longitude]));
        }
        if (returnRoute.length > 0) {
          returnRoute.forEach((p) => allPoints.push([p.latitude, p.longitude]));
        }
        tollStops.forEach((stop) => {
          const lat = toFiniteCoord(stop.latitude);
          const lng = toFiniteCoord(stop.longitude);
          if (lat !== null && lng !== null) {
            const snapped = closestPointOnRoute(lat, lng, snapRoute);
            allPoints.push([snapped.lat, snapped.lng]);
          }
        });

        if (allPoints.length > 0) {
          const bounds = L.latLngBounds(allPoints);
          try {
            mapRef.current.fitBounds(bounds, { padding: [50, 50] });
          } catch (_e) {
            // Ignore fit bounds errors
          }
        }
      }

      window.setTimeout(() => {
        mapRef.current?.invalidateSize();
      }, 100);
    }

    void drawMapElements();

    return () => {
      cancelled = true;
    };
  }, [
    status,
    terminalLocation,
    deliveryLocation,
    truckLocation,
    pickupLabel,
    dropoffLabel,
    forwardRoute,
    returnRoute,
    tollStops,
    terminalBoundary,
    geofenceRadius,
    mapRef,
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
        }}
      >
        <div ref={mapContainerRef} style={{ height: '100%', width: '100%' }} />

        {status === 'ready' && (
          <MapControls
            mapType={mapType}
            onMapTypeChange={setBaseMapType}
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
          />
        )}

        {status === 'error' && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'var(--surface)',
              opacity: 0.9,
            }}
          >
            <div style={{ textAlign: 'center' }}>
              <p style={{ fontSize: '0.875rem', fontWeight: '500', color: '#dc2626' }}>
                Map failed to load
              </p>
              <p
                style={{
                  fontSize: '0.75rem',
                  color: 'var(--muted-foreground)',
                  marginTop: '4px',
                }}
              >
                {errorMessage}
              </p>
            </div>
          </div>
        )}

        <p
          style={{
            borderTop: '1px solid var(--border)',
            backgroundColor: 'var(--background)',
            padding: '8px 12px',
            fontSize: '11px',
            color: 'var(--muted-foreground)',
          }}
        >
          OpenStreetMap · Positron theme
        </p>
      </div>
    </>
  );
}
