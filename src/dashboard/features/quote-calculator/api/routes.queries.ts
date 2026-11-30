'use client';

import { useQuery } from '@tanstack/react-query';
import { routesApi, type CalculateRoutePayload } from './routes.api';

export const routesQueries = {
  all: () => ['routes'],
  routes: () => [...routesQueries.all(), 'calculate'],
  route: (origin?: string, destination?: string, tripType?: string, jobId?: string) => [
    ...routesQueries.routes(),
    origin,
    destination,
    tripType,
    jobId,
  ],
  tolls: (origin?: string, destination?: string) => [
    ...routesQueries.all(),
    'tolls',
    origin,
    destination,
  ],
};

export function useCalculateRouteQuery(
  payload: CalculateRoutePayload & { enabled?: boolean },
) {
  const { enabled = true, ...queryPayload } = payload;

  return useQuery({
    queryKey: routesQueries.route(
      queryPayload.origin,
      queryPayload.destination,
      queryPayload.tripType,
      queryPayload.jobId,
    ),
    queryFn: () => routesApi.calculateRoute(queryPayload),
    enabled:
      enabled &&
      ((!!queryPayload.origin && !!queryPayload.destination) || !!queryPayload.jobId),
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
    retry: 1,
  });
}

export function useRouteTollsQuery(
  payload: CalculateRoutePayload & { enabled?: boolean },
) {
  const { enabled = true, origin, destination } = payload;

  return useQuery({
    queryKey: routesQueries.tolls(origin, destination),
    queryFn: () => routesApi.calculateTolls({ origin, destination }),
    enabled: enabled && !!origin && !!destination,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: 1,
  });
}
