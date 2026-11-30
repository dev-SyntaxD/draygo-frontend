'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/dashboard/lib/api/client';
import { showToast } from '@/dashboard/lib/toast';
import { getErrorMessage } from '@/dashboard/lib/api/error-utils';

/** `/api/v1/container-tracking`: containers you follow, their vessel and its live position. */
const BASE = '/api/v1/container-tracking';

export type WatchSource = 'draygo' | 'provider' | 'manual' | 'none';

export interface WatchPosition {
  latitude: number;
  longitude: number;
  speed: number | null;
  course: number | null;
  at: string | null;
}

export interface ContainerWatch {
  id: string;
  containerNumber: string;
  ownerCode: string;
  carrierName: string | null;
  source: WatchSource;
  vessel: { id: string; name: string; mmsi: string | null } | null;
  vesselName: string | null;
  voyage: string | null;
  job: { id: string; jobNumber: string } | null;
  shipmentStatus: string | null;
  origin: string | null;
  destination: string | null;
  eta: string | null;
  manualVessel: boolean;
  lastCheckedAt: string | null;
  lastError: string | null;
  position: WatchPosition | null;
}

export interface ContainerWatchEvent {
  id: string;
  kind: 'milestone' | 'vessel_change' | 'transshipment' | 'linked' | string;
  description: string;
  location: string | null;
  vesselName: string | null;
  at: string;
  actual: boolean;
}

export interface ContainerWatchDetail extends ContainerWatch {
  events: ContainerWatchEvent[];
  liveIssue: 'no_vessel' | 'no_mmsi' | 'no_signal' | null;
  live: {
    live: boolean;
    heading: number | null;
    navStatusLabel: string | null;
    destination: string | null;
    eta: string | null;
    track: Array<{ latitude: number; longitude: number; at: string }>;
  } | null;
  providerEnabled: boolean;
}

export interface VesselOption {
  id: string;
  name: string;
  imo: string | null;
  mmsi: string | null;
  trackable: boolean;
}

export const ctKeys = {
  all: ['container-tracking'] as const,
  list: ['container-tracking', 'list'] as const,
  detail: (id: string) => ['container-tracking', 'detail', id] as const,
  vessels: (q: string) => ['container-tracking', 'vessels', q] as const,
};

type Envelope<T> = { data: T };

export function useContainerWatchesQuery() {
  return useQuery({
    queryKey: ctKeys.list,
    queryFn: async () => (await apiClient.get<Envelope<ContainerWatch[]>>(BASE)).data,
    // Positions move: refresh the list now and then (live pushes patch it in between).
    refetchInterval: 120_000,
  });
}

export function useContainerWatchQuery(id: string | null) {
  return useQuery({
    queryKey: ctKeys.detail(id ?? ''),
    queryFn: async () =>
      (await apiClient.get<Envelope<ContainerWatchDetail>>(`${BASE}/${id}`)).data,
    enabled: !!id,
    refetchInterval: 300_000,
  });
}

export function useVesselOptionsQuery(q: string) {
  const term = q.trim();
  return useQuery({
    queryKey: ctKeys.vessels(term),
    queryFn: async () =>
      (
        await apiClient.get<Envelope<VesselOption[]>>(`${BASE}/vessels`, {
          params: { q: term },
        })
      ).data,
    enabled: term.length >= 2,
    staleTime: 60_000,
  });
}

function useDetailMutation<V>(
  fn: (v: V) => Promise<ContainerWatchDetail>,
  success?: string,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (d) => {
      qc.setQueryData(ctKeys.detail(d.id), d);
      void qc.invalidateQueries({ queryKey: ctKeys.list });
      if (success) showToast.success(success);
    },
    onError: (e) => showToast.error(getErrorMessage(e)),
  });
}

export function useTrackContainerMutation() {
  return useDetailMutation(
    async (containerNumber: string) =>
      (await apiClient.post<Envelope<ContainerWatchDetail>>(BASE, { containerNumber }))
        .data,
  );
}

export function useRefreshContainerMutation() {
  return useDetailMutation(
    async (id: string) =>
      (await apiClient.post<Envelope<ContainerWatchDetail>>(`${BASE}/${id}/refresh`))
        .data,
    'Container refreshed',
  );
}

export function useLinkVesselMutation() {
  return useDetailMutation(
    async ({ id, vesselId }: { id: string; vesselId: string | null }) =>
      (
        await apiClient.patch<Envelope<ContainerWatchDetail>>(`${BASE}/${id}/vessel`, {
          vesselId,
        })
      ).data,
    'Vessel updated',
  );
}

export function useRemoveContainerMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`${BASE}/${id}`);
      return id;
    },
    onSuccess: (id) => {
      qc.removeQueries({ queryKey: ctKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: ctKeys.list });
      showToast.success('Container removed');
    },
    onError: (e) => showToast.error(getErrorMessage(e)),
  });
}
