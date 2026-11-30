'use client';

import { RouteMap } from '@/dashboard/components/common/route-map';

interface RoutePoint {
  latitude: number;
  longitude: number;
}

interface TollStop {
  name?: string;
  exit?: string;
  vendor?: string;
  cashRate?: number;
  etcRate?: number;
  personalizedRate?: number;
  latitude?: number;
  longitude?: number;
}

interface QuoteCalculatorRouteMapProps {
  forwardPoints?: RoutePoint[];
  returnPoints?: RoutePoint[];
  terminalLocation?: RoutePoint;
  deliveryLocation?: RoutePoint;
  pickupLabel?: string;
  dropoffLabel?: string;
  tollStops?: TollStop[];
  height?: string;
  terminalBoundary?: Array<[number, number]> | Array<Array<[number, number]>> | null;
  geofenceRadius?: number;
  /** Live driver position (tracking). */
  truckLocation?: RoutePoint & { label?: string };
}

export function QuoteCalculatorRouteMap({
  forwardPoints = [],
  returnPoints = [],
  terminalLocation,
  deliveryLocation,
  pickupLabel,
  dropoffLabel,
  tollStops = [],
  height = '400px',
  terminalBoundary = null,
  geofenceRadius = 25,
  truckLocation,
}: QuoteCalculatorRouteMapProps) {
  return (
    <RouteMap
      truckLocation={truckLocation}
      forwardRoute={forwardPoints}
      returnRoute={returnPoints}
      terminalLocation={terminalLocation}
      deliveryLocation={deliveryLocation}
      pickupLabel={pickupLabel}
      dropoffLabel={dropoffLabel}
      tollStops={tollStops}
      height={height}
      terminalBoundary={terminalBoundary}
      geofenceRadius={geofenceRadius}
      width="100%"
    />
  );
}
