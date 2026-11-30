'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { apiClient } from '@/dashboard/lib/api/client';

/** `/api/v1/vessel-tracking`: live AIS positions and each vessel's timeline. */
export interface TrackedVessel {
  id: string;
  name: string;
  imoNumber: string | null;
  mmsi: string | null;
  tracked: boolean;
  /** Tracking switched on for this vessel (tracked even without an open job). */
  trackingEnabled: boolean;
  live: boolean;
  latitude: number | null;
  longitude: number | null;
  speed: number | null;
  course: number | null;
  heading: number | null;
  navStatus: number | null;
  navStatusLabel: string | null;
  destination: string | null;
  eta: string | null;
  lastPositionAt: string | null;
  openJobs: number;
}

export interface VesselTimelineEvent {
  id: string;
  type: string;
  detail: string | null;
  latitude: number | null;
  longitude: number | null;
  at: string;
}

export interface VesselJob {
  id: string;
  jobNumber: string;
  containerNumber: string | null;
  status: string;
  pickupAddress: string | null;
}

export interface VesselDetail extends TrackedVessel {
  track: Array<{
    latitude: number;
    longitude: number;
    speed: number | null;
    at: string;
  }>;
  events: VesselTimelineEvent[];
  jobs: VesselJob[];
}

export interface VesselStreamStatus {
  configured: boolean;
  leader: boolean;
  connected: boolean;
  trackedVessels: number;
  lastMessageAt: string | null;
  lastError: string | null;
}

interface Envelope<T> {
  message: string;
  data: T;
}

const BASE = '/api/v1/vessel-tracking';
/** Positions arrive continuously; refresh the page data every 30 s. */
const REFRESH_MS = 30_000;

export function useTrackedVesselsQuery(search = '') {
  return useQuery({
    queryKey: ['vessel-tracking', 'list', search],
    queryFn: async () =>
      (
        await apiClient.get<Envelope<TrackedVessel[]>>(`${BASE}/vessels`, {
          params: { search: search.trim() || undefined },
        })
      ).data,
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  });
}

export function useVesselDetailQuery(id: string | null, hours = 48) {
  return useQuery({
    queryKey: ['vessel-tracking', 'detail', id, hours],
    queryFn: async () =>
      (
        await apiClient.get<Envelope<VesselDetail>>(
          `${BASE}/vessels/${encodeURIComponent(id!)}`,
          { params: { hours } },
        )
      ).data,
    enabled: !!id,
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  });
}

/** Switch live tracking on/off for a vessel (tracked even when no open job uses it). */
export function useSetVesselTrackingMutation(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (enabled: boolean) =>
      (
        await apiClient.patch<Envelope<TrackedVessel>>(
          `${BASE}/vessels/${encodeURIComponent(id)}/tracking`,
          { enabled },
        )
      ).data,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['vessel-tracking'] }),
  });
}

export function useVesselStreamStatusQuery() {
  return useQuery({
    queryKey: ['vessel-tracking', 'status'],
    queryFn: async () =>
      (await apiClient.get<Envelope<VesselStreamStatus>>(`${BASE}/status`)).data,
    refetchInterval: 60_000,
  });
}
