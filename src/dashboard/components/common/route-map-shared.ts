/**
 * Pieces shared by the Mapbox and Leaflet route maps (components/common/route-map*.tsx):
 * prop types, marker artwork, toll snapping and boundary parsing.
 */

export interface RoutePoint {
  latitude: number;
  longitude: number;
}

export interface TollStop {
  name?: string;
  exit?: string;
  vendor?: string;
  cashRate?: number;
  etcRate?: number;
  latitude?: number;
  longitude?: number;
}

export type TerminalBoundary =
  | Array<[number, number]>
  | Array<Array<[number, number]>>
  | null;

export interface RouteMapProps {
  /** Terminal / pickup location. */
  terminalLocation?: RoutePoint;
  /** Delivery / drop-off location. */
  deliveryLocation?: RoutePoint;
  /** Live driver position (tracking): the truck artwork moves here, the terminal gets a pin. */
  truckLocation?: RoutePoint & { label?: string };
  pickupLabel?: string;
  dropoffLabel?: string;
  forwardRoute?: RoutePoint[];
  returnRoute?: RoutePoint[];
  tollStops?: TollStop[];
  /** Terminal boundary polygon(s), GeoJSON order ([lng, lat]). */
  terminalBoundary?: TerminalBoundary;
  /** Geofence radius around the terminal, in miles. */
  geofenceRadius?: number;
  height?: string;
  width?: string;
}

export const ROUTE_COLORS = {
  forward: '#00113f',
  return: '#dc143c',
  geofence: '#16a34a',
  boundary: '#00113F',
} as const;

export function toFiniteCoord(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Nearest route vertex to a point (Laravel getClosestPointOnRoute), for snapping tolls. */
export function closestPointOnRoute(
  lat: number,
  lng: number,
  route: RoutePoint[],
): { lat: number; lng: number } {
  if (!route.length) return { lat, lng };
  let closest = route[0];
  let minDist = Number.POSITIVE_INFINITY;
  for (const point of route) {
    const dLat = point.latitude - lat;
    const dLng = point.longitude - lng;
    const dist = dLat * dLat + dLng * dLng;
    if (dist < minDist) {
      minDist = dist;
      closest = point;
    }
  }
  return { lat: closest.latitude, lng: closest.longitude };
}

/** Toll stops with usable coordinates, snapped onto the route. */
export function snappedTollStops(
  tollStops: TollStop[],
  route: RoutePoint[],
): Array<{ stop: TollStop; lat: number; lng: number }> {
  const out: Array<{ stop: TollStop; lat: number; lng: number }> = [];
  for (const stop of tollStops) {
    const lat = toFiniteCoord(stop.latitude);
    const lng = toFiniteCoord(stop.longitude);
    if (lat === null || lng === null || (lat === 0 && lng === 0)) continue;
    const snapped = closestPointOnRoute(lat, lng, route);
    out.push({ stop, lat: snapped.lat, lng: snapped.lng });
  }
  return out;
}

/** Flattens single or multi polygons ([lng, lat] pairs) into rings of [lat, lng]. */
export function extractBoundaryPolygons(
  data: TerminalBoundary | undefined,
): Array<Array<[number, number]>> {
  const polygons: Array<Array<[number, number]>> = [];
  type CoordArray = Array<number[]>;
  const walk = (d: CoordArray | CoordArray[]) => {
    if (!Array.isArray(d) || !d.length) return;
    if (Array.isArray(d[0]) && Array.isArray(d[0][0])) {
      (d as CoordArray[]).forEach(walk);
      return;
    }
    const ring = (d as CoordArray)
      .map((coord) => {
        const lat = parseFloat(String(coord[1]));
        const lng = parseFloat(String(coord[0]));
        return Number.isFinite(lat) && Number.isFinite(lng)
          ? ([lat, lng] as [number, number])
          : null;
      })
      .filter((c): c is [number, number] => c !== null);
    if (ring.length > 0) polygons.push(ring);
  };
  if (data && Array.isArray(data)) walk(data as CoordArray | CoordArray[]);
  return polygons;
}

export const createPickupMarkerHTML = () => `
    <div class="pickup-marker-animated" style="filter: drop-shadow(0 2px 8px rgba(0,0,0,0.35));">
      <img src="/assets/icons/map_route_start_truck_drayage.svg" alt="Terminal / Pickup" style="width: 48px; height: 48px; position: relative; z-index: 2;" />
    </div>
  `;

/** Plain terminal pin, used when the truck artwork marks the live driver position instead. */
export const createTerminalPinHTML = () => `
    <div style="width: 18px; height: 18px; border-radius: 9999px; background: #16a34a; border: 3px solid #fff; box-shadow: 0 1px 4px rgba(0,0,0,0.4);"></div>
  `;

export const createDropMarkerHTML = () => `
    <div class="dropoff-marker-animated" style="filter: drop-shadow(0 2px 8px rgba(0,0,0,0.35));">
      <img src="/assets/icons/map_route_end_warehouse_drayage.svg" alt="Drop Location" style="width: 48px; height: 48px; position: relative; z-index: 2;" />
    </div>
  `;

export const createTollMarkerHTML = () => `
    <div style="display: flex; align-items: center; justify-content: center; filter: drop-shadow(0 2px 8px rgba(0,0,0,0.35));">
      <img src="/assets/icons/toll.svg" alt="Toll Stop" style="width: 100px; height: 70px;" />
    </div>
  `;

/** Pulsing halo behind the pickup / drop-off markers. */
export const ROUTE_MARKER_CSS = `
  @keyframes pulse {
    0% { transform: scale(0.8); opacity: 0; }
    10% { opacity: 1; }
    100% { transform: scale(2); opacity: 0; }
  }
  .pickup-marker-animated, .dropoff-marker-animated {
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    width: 40px;
    height: 40px;
  }
  .pickup-marker-animated::before, .dropoff-marker-animated::before {
    content: '';
    position: absolute;
    top: -15px;
    left: -25px;
    right: -15px;
    bottom: -25px;
    border-radius: 50%;
    animation: pulse 2s infinite forwards;
  }
  .pickup-marker-animated::before { background-color: #00113f; }
  .dropoff-marker-animated::before { background-color: #dc143c; z-index: 0; }
`;
