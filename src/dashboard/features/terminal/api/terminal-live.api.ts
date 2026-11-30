'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from'@/dashboard/lib/api/client';
import type { TerminalGeofence } from '../types/terminal.types';

export type TruckStage = 'inbound' | 'in_terminal' | 'departed';
export type TruckLeg = 'pickup' | 'return';

export interface LiveTruck {
  jobId: string;
  jobNumber: string;
  leg: TruckLeg;
  stage: TruckStage;
  since: string | null;
  arrivedAt: string | null;
  departedAt: string | null;
  minutesInside: number | null;
  driverId: string | null;
  driverName: string | null;
  containerNumber: string | null;
  statusPlace: string;
  destination: string | null;
  appointment: { window: string; confirmationNumber: string | null } | null;
  position: {
    lat: number;
    lng: number;
    speedMps: number | null;
    heading: number | null;
    recordedAt: string;
  } | null;
}

export interface LiveAppointment {
  id: string;
  type: string;
  status: string;
  containerNumber: string;
  windowStart: string;
  windowEnd: string | null;
  confirmationNumber: string | null;
  driverName: string | null;
  jobId: string | null;
  jobNumber: string | null;
}

export interface LiveContainer {
  jobId: string;
  jobNumber: string;
  containerNumber: string;
  leg: TruckLeg;
  statusPlace: string;
  lastFreeDay: string | null;
  freeDaysLeft: number | null;
  appointment: string | null;
  driverName: string | null;
  stage: TruckStage | null;
  /** Still in the terminal yard waiting for pick-up. */
  inYard: boolean;
}

export interface LiveVessel {
  id: string;
  name: string;
  mmsi: string | null;
  lat: number | null;
  lng: number | null;
  speed: number | null;
  heading: number | null;
  navStatusLabel: string | null;
  destination: string | null;
  eta: string | null;
  lastPositionAt: string | null;
  distanceKm: number | null;
  atTerminal: boolean;
  ourContainers: number;
}

/** The terminal's own stored details. */
export interface TerminalProfile {
  operator: string | null;
  about: string | null;
  port: { name: string; code: string } | null;
  types: string[];
  address: string | null;
  zip: string | null;
  timezone: string | null;
  congestion: number;
  capacity: {
    capacity: number | null;
    containers: number | null;
    hasContainerCrane: boolean;
    grossTonnage: string | null;
  } | null;
  metrics: {
    congestion: number | null;
    portCalls: number | null;
    records: number | null;
    source: string | null;
    updatedAt: string;
  } | null;
  contact: {
    phone: string | null;
    email: string | null;
    website: string | null;
  } | null;
  social: {
    instagram: string | null;
    facebook: string | null;
    twitter: string | null;
  } | null;
  photos: Array<{ url: string; caption: string | null }>;
  rates: { count: number; minAmount: number; maxAmount: number } | null;
}

export interface TerminalLive {
  terminal: {
    id: string;
    name: string;
    code: string;
    lat: number | null;
    lng: number | null;
    city: string | null;
    state: string | null;
  };
  geofence: TerminalGeofence | null;
  profile: TerminalProfile;
  generatedAt: string;
  kpis: {
    gateIn24h: number;
    gateOut24h: number;
    gateMoves24h: number;
    avgTurnMinutes: number | null;
    trucksInside: number;
    trucksInbound: number;
    appointmentsToday: number;
    vesselsAtBerth: number;
  };
  trucks: LiveTruck[];
  appointments: LiveAppointment[];
  containers: LiveContainer[];
  vessels: LiveVessel[];
}

/** How often the live terminal refreshes (GPS, geofence events, AIS). */
export const TERMINAL_LIVE_REFRESH_MS = 15_000;

export async function fetchTerminalLive(id: string): Promise<TerminalLive> {
  const res = await apiClient.get<{ message: string; data: TerminalLive }>(
    `/api/v1/terminal/${encodeURIComponent(id)}/live`,
  );
  return res.data;
}

/** Live terminal data, refreshed every 15 s while the page is open. */
export function useTerminalLiveQuery(id: string | null) {
  return useQuery({
    queryKey: ['terminal', 'live', id],
    queryFn: () => fetchTerminalLive(id!),
    enabled: !!id,
    refetchInterval: TERMINAL_LIVE_REFRESH_MS,
    refetchIntervalInBackground: false,
    staleTime: 5_000,
  });
}
