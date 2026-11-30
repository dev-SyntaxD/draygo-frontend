'use client';

import { useQuery } from '@tanstack/react-query';
import type { PaginationParams } from '@/dashboard/types/shared-types';
import { fetchContainerTypes, fetchContainerType } from './container-type.api';
import type { ContainerTypesListResponse } from '../types/container-type.types';

export function useContainerTypesQuery(params?: PaginationParams) {
  return useQuery<ContainerTypesListResponse>({
    queryKey: ['container-types', params],
    queryFn: () =>
      fetchContainerTypes(params as Record<string, string | number | undefined>),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

export function useContainerTypeQuery(id: string | null) {
  return useQuery({
    queryKey: ['container-type', id],
    queryFn: () => fetchContainerType(id as string),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}
