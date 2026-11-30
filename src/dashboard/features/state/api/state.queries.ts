'use client';

import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { fetchStates, fetchState, type StateQueryParams } from './state.api';
import type { GetStatesResponse, GetStateResponse } from '../types/state.types';

export function useStatesQuery(
  params?: StateQueryParams,
  options?: { enabled?: boolean },
) {
  return useQuery<GetStatesResponse>({
    queryKey: ['states', params],
    queryFn: () => fetchStates(params),
    enabled: options?.enabled ?? !!params,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    placeholderData: keepPreviousData,
  });
}

export function useStateQuery(id?: string | number | null) {
  return useQuery<GetStateResponse>({
    queryKey: ['state', id],
    queryFn: () => fetchState(id as string | number),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}
