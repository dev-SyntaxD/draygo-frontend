'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/dashboard/lib/api/client';

/** Shapes of `GET /tracking/jobs/:jobId/*` (apps/api/src/modules/tracking). */
export type TrackingStopType = 'PICKUP' | 'WAYPOINT' | 'DELIVERY' | 'RETURN';

export interface TrackingStopView {
  key: string;
  type: TrackingStopType;
  name: string | null;
  lat: number;
  lng: number;
  radiusM: number;
  arrived: boolean;
  departed: boolean;
  inside: boolean;
}

export interface TrackingLatest {
  jobId: string;
  jobStatus: string;
  trackingActive: boolean;
  /** NOT_TRACKING, AWAITING_SIGNAL, EN_ROUTE, ROUTE_COMPLETED, AT_<TYPE>, EN_ROUTE_TO_<TYPE> */
  status: string;
  stale: boolean;
  position: {
    lat: number;
    lng: number;
    accuracyM: number | null;
    speedMps: number | null;
    heading: number | null;
    recordedAt: string;
    receivedAt: string;
  } | null;
  currentStop: TrackingStopView | null;
  nextStop: TrackingStopView | null;
  eta: {
    distanceMeters: number;
    durationSeconds: number;
    etaAt: string;
    provider: string;
    confidence: 'low' | 'medium' | 'high';
  } | null;
  stops: TrackingStopView[];
}

export interface TrackingHistory {
  jobId: string;
  from: string;
  to: string;
  totalPoints: number;
  returnedPoints: number;
  polyline: string;
  points: Array<{
    lat: number;
    lng: number;
    recordedAt: string;
    speedMps: number | null;
    heading: number | null;
  }>;
}

export interface TrackingEvent {
  id: string;
  type: 'ARRIVED' | 'DEPARTED';
  stopType: TrackingStopType;
  stopKey: string;
  stopName: string | null;
  occurredAt: string;
  latitude: number;
  longitude: number;
  source: string;
}

export interface TrackingDetention {
  jobId: string;
  currency: string;
  ratePerHour: string;
  freeMinutes: number;
  incrementMinutes: number;
  asOf: string;
  totalCharge: string;
  stops: Array<{
    stopKey: string;
    stopType: TrackingStopType;
    stopName: string | null;
    status: string;
    arrivedAt: string | null;
    departedAt: string | null;
    detentionStartsAt: string | null;
    dwellSeconds: number;
    billableSeconds: number;
    billedMinutes: number;
    charge: string;
  }>;
}

/** `GET /tracking/jobs/:jobId/driver-position`: live from the driver's Traccar devices. */
export interface DriverPosition {
  driverId: string | null;
  position: {
    deviceId: number;
    deviceName: string;
    lat: number;
    lng: number;
    speedMps: number;
    heading: number;
    recordedAt: string;
  } | null;
}

type Envelope<T> = { success: boolean; message: string; data: T };

const base = (jobId: string) => `/api/v1/tracking/jobs/${encodeURIComponent(jobId)}`;

export const trackingApi = {
  latest: async (jobId: string) =>
    (await apiClient.get<Envelope<TrackingLatest>>(`${base(jobId)}/latest`)).data,
  driverPosition: async (jobId: string) =>
    (await apiClient.get<Envelope<DriverPosition>>(`${base(jobId)}/driver-position`))
      .data,
  history: async (
    jobId: string,
    params?: { from?: string; to?: string; maxPoints?: number },
  ) =>
    (
      await apiClient.get<Envelope<TrackingHistory>>(`${base(jobId)}/history`, {
        params,
      })
    ).data,
  events: async (jobId: string) =>
    (await apiClient.get<Envelope<TrackingEvent[]>>(`${base(jobId)}/events`)).data ??
    [],
  detention: async (jobId: string) =>
    (await apiClient.get<Envelope<TrackingDetention>>(`${base(jobId)}/detention`)).data,
};

/** Live position refreshes every 30 s while the page is open (realtime push is off). */
export function useTrackingLatestQuery(jobId: string, enabled = true) {
  return useQuery({
    enabled,
    // Website: only the job's parties may read tracking; a 404 means \"not visible\", no retries.
    retry: false,
    queryKey: ['tracking', jobId, 'latest'],
    queryFn: () => trackingApi.latest(jobId),
    refetchInterval: 30_000,
    staleTime: 15_000,
  });
}

/** The driver's live GPS position, refreshed every 15 s. */
export function useDriverPositionQuery(jobId: string, enabled = true) {
  return useQuery({
    enabled,
    // Website: only the job's parties may read tracking; a 404 means \"not visible\", no retries.
    retry: false,
    queryKey: ['tracking', jobId, 'driver-position'],
    queryFn: () => trackingApi.driverPosition(jobId),
    refetchInterval: 15_000,
    staleTime: 10_000,
  });
}

export function useTrackingHistoryQuery(jobId: string, enabled = true) {
  return useQuery({
    enabled,
    // Website: only the job's parties may read tracking; a 404 means \"not visible\", no retries.
    retry: false,
    queryKey: ['tracking', jobId, 'history'],
    queryFn: () => trackingApi.history(jobId, { maxPoints: 500 }),
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
}

export function useTrackingEventsQuery(jobId: string, enabled = true) {
  return useQuery({
    enabled,
    // Website: only the job's parties may read tracking; a 404 means \"not visible\", no retries.
    retry: false,
    queryKey: ['tracking', jobId, 'events'],
    queryFn: () => trackingApi.events(jobId),
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
}

export function useTrackingDetentionQuery(jobId: string, enabled = true) {
  return useQuery({
    enabled,
    // Website: only the job's parties may read tracking; a 404 means \"not visible\", no retries.
    retry: false,
    queryKey: ['tracking', jobId, 'detention'],
    queryFn: () => trackingApi.detention(jobId),
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
}
