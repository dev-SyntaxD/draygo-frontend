'use client';

import { useQuery, keepPreviousData } from '@tanstack/react-query';
import type { PaginationParams } from '@/dashboard/types/shared-types';
import { fetchTerminals, fetchTerminal, fetchTerminalGeofence } from './terminal.api';
import type { TerminalsListResponse } from '../types/terminal.types';

export function useTerminalsQuery(
  params?: PaginationParams & { enabled?: boolean; terminalTypeId?: string | number },
) {
  const enabled = params?.enabled !== false;

  return useQuery<TerminalsListResponse>({
    queryKey: [
      'terminals',
      params?.cursor,
      params?.limit,
      params?.sortBy,
      params?.sortOrder,
      params?.search,
      params?.terminalTypeId,
    ],
    queryFn: () =>
      fetchTerminals(params as Record<string, string | number | undefined>),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useTerminalQuery(id: string | null) {
  return useQuery({
    queryKey: ['terminal', id],
    queryFn: () => fetchTerminal(id as string),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

/** Always fresh: the shape lives in Traccar and can change there. */
export function useTerminalGeofenceQuery(id: string | null) {
  return useQuery({
    queryKey: ['terminal-geofence', id],
    queryFn: () => fetchTerminalGeofence(id as string),
    enabled: !!id,
    staleTime: 0,
  });
}
