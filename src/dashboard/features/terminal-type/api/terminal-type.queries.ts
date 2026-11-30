'use client';

import { useQuery, keepPreviousData } from '@tanstack/react-query';
import type { PaginationParams } from '@/dashboard/types/shared-types';
import { fetchTerminalTypes, fetchTerminalType } from './terminal-type.api';
import type {
  TerminalTypesListResponse,
  TerminalTypeResponse,
} from '../types/terminal-type.types';

export function useTerminalTypesQuery(params?: PaginationParams) {
  return useQuery<TerminalTypesListResponse>({
    queryKey: [
      'terminal-types',
      params?.cursor,
      params?.limit,
      params?.search,
      params?.sortBy,
      params?.sortOrder,
    ],
    queryFn: () =>
      fetchTerminalTypes(
        params as {
          cursor?: string;
          limit?: number;
          search?: string;
          sortBy?: string;
          sortOrder?: 'asc' | 'desc';
        },
      ),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    placeholderData: keepPreviousData,
    retry: 1,
  });
}

export function useTerminalTypeQuery(id: string) {
  return useQuery<TerminalTypeResponse>({
    queryKey: ['terminal-type', id],
    queryFn: () => fetchTerminalType(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}
