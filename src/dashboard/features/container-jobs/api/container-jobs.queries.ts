import { useQuery } from '@tanstack/react-query';
import { containerJobsApi } from './container-jobs.api';

export function useJobDetailQuery(id: string | null | undefined) {
  return useQuery({
    queryKey: ['jobs', 'detail', id ?? ''],
    queryFn: () => containerJobsApi.getById(id!),
    enabled: !!id,
    retry: false,
    staleTime: 30 * 1000,
  });
}

export function useJobEventsQuery(id: string | null | undefined) {
  return useQuery({
    queryKey: ['jobs', 'events', id ?? ''],
    queryFn: () => containerJobsApi.getEvents(id!),
    enabled: !!id,
    retry: false,
    staleTime: 30 * 1000,
  });
}
