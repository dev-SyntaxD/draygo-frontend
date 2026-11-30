'use client';

import { useQuery } from '@tanstack/react-query';
import {
  quoteCalculatorApi,
  type ICalculateDistancePayload,
  type ICalculateQuotePayload,
} from './quote-calculator.api';
import type { CalculateDistanceResponseData } from '../types/quote-calculator.types';

export const quoteCalculatorQueries = {
  all: () => ['quote-calculator'],
  distances: () => [...quoteCalculatorQueries.all(), 'distance'],
  distance: (
    terminalId: string | null,
    deliveryLat: number | null,
    deliveryLng: number | null,
    country?: string,
    state?: string,
    tripType?: string,
  ) => [
    ...quoteCalculatorQueries.distances(),
    terminalId,
    deliveryLat,
    deliveryLng,
    country,
    state,
    tripType,
  ],
  quotes: () => [...quoteCalculatorQueries.all(), 'quote'],
  quote: (
    terminalId: string | null,
    distance: number | null,
    shipmentType?: string,
    country?: string,
    state?: string,
    tripType?: string,
  ) => [
    ...quoteCalculatorQueries.quotes(),
    terminalId,
    distance,
    shipmentType,
    country,
    state,
    tripType,
  ],
  fullRoutes: () => [...quoteCalculatorQueries.all(), 'full-route'],
  fullRoute: (origin?: string, destination?: string, tripType?: string) => [
    ...quoteCalculatorQueries.fullRoutes(),
    origin,
    destination,
    tripType,
  ],
  accessorials: () => [...quoteCalculatorQueries.all(), 'accessorials'],
};

export interface IUseCalculateDistanceParams {
  terminalId: string | null;
  deliveryAddress: string;
  deliveryLatitude: number | null;
  deliveryLongitude: number | null;
  pickupAddress?: string;
  pickupLatitude?: number | null;
  pickupLongitude?: number | null;
  country?: string;
  state?: string;
  tripType?: 'one' | 'round';
  enabled?: boolean;
}

export function useCalculateDistanceQuery(params: IUseCalculateDistanceParams) {
  const {
    terminalId,
    deliveryAddress,
    deliveryLatitude,
    deliveryLongitude,
    pickupAddress,
    pickupLatitude,
    pickupLongitude,
    country,
    state,
    tripType,
    enabled = true,
  } = params;

  return useQuery({
    queryKey: quoteCalculatorQueries.distance(
      terminalId,
      deliveryLatitude,
      deliveryLongitude,
      country,
      state,
      tripType,
    ),
    queryFn: async (): Promise<CalculateDistanceResponseData> => {
      if (!terminalId || !deliveryAddress) {
        throw new Error('Terminal ID and delivery address are required');
      }

      if (
        typeof deliveryLatitude !== 'number' ||
        typeof deliveryLongitude !== 'number'
      ) {
        throw new Error('Delivery latitude and longitude are required');
      }

      const payload: ICalculateDistancePayload = {
        terminalId,
        deliveryAddress,
        deliveryLatitude,
        deliveryLongitude,
      };

      // Add optional pickup info if provided
      if (pickupAddress) {
        payload.pickupAddress = pickupAddress;
      }
      if (typeof pickupLatitude === 'number') {
        payload.pickupLatitude = pickupLatitude;
      }
      if (typeof pickupLongitude === 'number') {
        payload.pickupLongitude = pickupLongitude;
      }
      if (country) {
        payload.country = country;
      }
      if (state) {
        payload.state = state;
      }
      if (tripType) {
        payload.tripType = tripType;
      }

      return quoteCalculatorApi.calculateDistance(payload);
    },
    enabled:
      enabled &&
      !!(
        terminalId &&
        deliveryAddress?.trim() &&
        typeof deliveryLatitude === 'number' &&
        typeof deliveryLongitude === 'number'
      ),
    retry: 0,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

export interface IUseCalculateQuoteParams {
  terminalId: string | null;
  distance: number | null;
  shipmentType?: 'import' | 'export' | 'empty' | 'street_turn' | 'port_to_port';
  country?: string;
  state?: string;
  tripType?: 'one' | 'round';
  fuelSurchargeMode?: 'percent' | 'permile' | 'fixed' | 'none';
  enabled?: boolean;
}

export function useCalculateQuoteQuery(params: IUseCalculateQuoteParams) {
  const {
    terminalId,
    distance,
    shipmentType,
    country,
    state,
    tripType,
    fuelSurchargeMode,
    enabled = true,
  } = params;

  return useQuery({
    queryKey: [
      ...quoteCalculatorQueries.quote(
        terminalId,
        distance,
        shipmentType,
        country,
        state,
        tripType,
      ),
      fuelSurchargeMode,
    ],
    queryFn: async (): Promise<CalculateDistanceResponseData> => {
      if (!terminalId || typeof distance !== 'number') {
        throw new Error('Terminal ID and distance are required');
      }

      const payload: ICalculateQuotePayload = {
        terminalId,
        distance,
        ...(shipmentType && { shipmentType }),
        ...(country && { country }),
        ...(state && { state }),
        ...(tripType && { tripType }),
        ...(fuelSurchargeMode && { fuelSurchargeMode }),
      };

      return quoteCalculatorApi.calculateQuote(payload);
    },
    enabled: enabled && !!(terminalId && typeof distance === 'number'),
    retry: 0,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

export interface AccessorialChargeData {
  id: string;
  name: string;
  amount: number;
  isDefault?: boolean;
}

export interface IUseCalculateFullRouteParams {
  origin?: string; // Can be terminal ID or "lat,lng"
  destination?: string; // "lat,lng" format
  pickupStateCode?: string;
  dropoffStateCode?: string;
  dropoffZipcode?: string;
  selectedDate?: string;
  selectedTime?: string;
  grossWeight?: number;
  containerType?: string;
  tripType?: 'one' | 'round';
  enabled?: boolean;
  calculateTrigger?: number; // Trigger value to force refetch
  /** Selected accessorials; the API adds them to the Board/Express totals. */
  accessorialChargeIds?: string[];
}

export function useCalculateFullRouteQuery(params: IUseCalculateFullRouteParams) {
  const {
    origin,
    destination,
    pickupStateCode = 'NJ',
    dropoffStateCode = 'NY',
    dropoffZipcode,
    selectedDate = new Date().toISOString().split('T')[0],
    selectedTime = '10:00 AM',
    grossWeight,
    containerType,
    tripType = 'round',
    enabled = true,
    calculateTrigger = 0,
    accessorialChargeIds,
  } = params;
  const sortedChargeIds = accessorialChargeIds
    ? [...accessorialChargeIds].sort()
    : undefined;

  return useQuery({
    queryKey: [
      ...quoteCalculatorQueries.fullRoute(origin, destination, tripType),
      calculateTrigger,
      sortedChargeIds,
    ],
    // Toggling a charge refetches the same quote: keep showing it meanwhile.
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[previousQuery.queryKey.length - 2] === calculateTrigger
        ? previousData
        : undefined,
    queryFn: async () => {
      if (!origin || !destination) {
        throw new Error('Origin and destination are required');
      }

      return quoteCalculatorApi.calculateFullRoute({
        origin,
        destination,
        pickup_state_code: pickupStateCode,
        dropoff_state_code: dropoffStateCode,
        dropoff_zipcode: dropoffZipcode,
        selectedDate,
        selectedTime,
        gross_weight: grossWeight,
        container_type: containerType,
        trip_type: tripType,
        accessorial_charge_ids: sortedChargeIds,
      });
    },
    enabled: enabled && !!(origin?.trim() && destination?.trim()),
    retry: 0,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function useAccessorialChargesQuery() {
  return useQuery({
    queryKey: quoteCalculatorQueries.accessorials(),
    queryFn: async (): Promise<AccessorialChargeData[]> => {
      const response = await quoteCalculatorApi.getAccessorialCharges();
      return response;
    },
    staleTime: 60 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
  });
}
