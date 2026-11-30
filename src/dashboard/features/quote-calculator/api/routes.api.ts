'use client';

import { apiClient } from '@/dashboard/lib/api/client';
import { API_TIMEOUT } from '@/dashboard/lib/api/config';

export interface CalculateRoutePayload {
  origin: string; // "lat,lng"
  destination: string; // "lat,lng"
  tripType?: 'one' | 'round';
  jobId?: string;
}

export interface RoutePoint {
  latitude: number;
  longitude: number;
}

export interface CalculateRouteResponse {
  success: boolean;
  data: {
    metrics: {
      distance: { value: number; unit: string };
      duration: { value: number; unit: string };
    };
    route: {
      points: RoutePoint[];
      summary: { totalDistance: number; totalTime: number };
    };
    forward?: {
      points: RoutePoint[];
      summary: { totalDistance: number; totalTime: number };
    };
    return?: {
      points: RoutePoint[];
      summary: { totalDistance: number; totalTime: number };
    };
    tolls?: Array<{
      name?: string;
      exit?: string;
      vendor?: string;
      cashRate?: number;
      etcRate?: number;
      latitude?: number;
      longitude?: number;
      location?: { lat?: number; lng?: number };
    }>;
  };
  error?: string;
  timestamp?: string;
}

export const routesApi = {
  async calculateRoute(
    payload: CalculateRoutePayload,
  ): Promise<CalculateRouteResponse> {
    try {
      // Valhalla truck routing can take 10+ s per leg; match the API's 60 s Valhalla timeout.
      return await apiClient.post('/api/v1/routes/calculate', payload, {
        timeout: API_TIMEOUT.VERY_LONG,
      });
    } catch (error) {
      console.error('Route calculation failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to calculate route',
        data: {
          metrics: {
            distance: { value: 0, unit: 'miles' },
            duration: { value: 0, unit: 'hours' },
          },
          route: { points: [], summary: { totalDistance: 0, totalTime: 0 } },
        },
      };
    }
  },

  async calculateTolls(payload: CalculateRoutePayload): Promise<{
    success: boolean;
    data?: {
      tolls?: CalculateRouteResponse['data']['tolls'];
    };
  }> {
    try {
      return await apiClient.post('/api/v1/routes/tolls', payload, {
        timeout: 60000,
      });
    } catch (error) {
      console.error('Toll lookup failed:', error);
      return { success: false, data: { tolls: [] } };
    }
  },
};
