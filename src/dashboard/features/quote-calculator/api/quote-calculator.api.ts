import { apiClient } from '@/dashboard/lib/api/client';
import { API_TIMEOUT } from '@/dashboard/lib/api/config';
import type { CalculateDistanceResponseData } from '../types/quote-calculator.types';
import type { QuoteApiResponse } from '@/dashboard/features/quote-calculator/types/quote-api.types';

export interface ICalculateDistancePayload {
  terminalId: string;
  pickupAddress?: string;
  pickupLatitude?: number;
  pickupLongitude?: number;
  deliveryAddress: string;
  deliveryLatitude: number;
  deliveryLongitude: number;
  country?: string;
  state?: string;
  tripType?: 'one' | 'round';
}

export interface ICalculateQuotePayload {
  terminalId: string;
  distance: number;
  shipmentType?: 'import' | 'export' | 'empty' | 'street_turn' | 'port_to_port';
  country?: string;
  state?: string;
  tripType?: 'one' | 'round';
  fuelSurchargeMode?: 'percent' | 'permile' | 'fixed' | 'none';
}

export interface IFullRouteCalculationPayload {
  origin: string;
  destination: string;
  pickup_state_code: string;
  dropoff_state_code: string;
  dropoff_zipcode?: string;
  selectedDate: string;
  selectedTime: string;
  gross_weight?: number;
  container_type?: string;
  trip_type?: 'one' | 'round';
  /** Accessorials added to the Board/Express totals. Omitted = default charges, [] = none. */
  accessorial_charge_ids?: string[];
}

export interface ISaveQuotePayload {
  shipmentType: string;
  terminalTypeId: string;
  terminalId: string;
  containerTypeId?: string;
  weight?: string;
  tripType: string;
  surchargeMode: string;
  pickupAddress?: string;
  pickupLatitude?: number;
  pickupLongitude?: number;
  deliveryAddress: string;
  deliveryLatitude: number;
  deliveryLongitude: number;
  state?: string;
  country?: string;
  county?: string;
  oneWayDistance: number;
  chargeDistance: number;
  estimatedTimeMinutes?: number;
  baseFare: number;
  distanceFee: number;
  containerMultiplier: number;
  containerMultiplierLabel?: string;
  fuelPrice?: number;
  fuelGallons?: number;
  fuelCost?: number;
  fuelSurchargeMode: string;
  fuelSurchargeAmount?: number;
  fuelSurchargePercent?: number;
  congestionFee?: number;
  countyCongestion?: number;
  countyDrayage?: number;
  regionAdditionalDrayage?: number;
  tolls?: number;
  loadBoardFee?: number;
  chassisCharges?: number;
  prePull?: number;
  smartContractFee?: number;
  accessorialChargesTotal?: number;
  subtotal: number;
  estimatedTotal: number;
  selectedCharges?: Array<{ id: string; name: string; amount: number }>;
}

export const quoteCalculatorApi = {
  /**
   * Calculate distance between pickup/terminal and delivery address
   * Returns only distance calculation without pricing
   */
  calculateDistance: async (
    payload: ICalculateDistancePayload,
  ): Promise<CalculateDistanceResponseData> => {
    const response = await apiClient.post<{
      success: boolean;
      message: string;
      data: CalculateDistanceResponseData;
    }>('/api/v1/quote-calculator/calculate-distance', payload);
    return response.data;
  },

  /**
   * Calculate quote pricing based on distance and shipment parameters
   * Takes a distance value (auto-calculated or manual override)
   */
  calculateQuote: async (
    payload: ICalculateQuotePayload,
  ): Promise<CalculateDistanceResponseData> => {
    const response = await apiClient.post<{
      success: boolean;
      message: string;
      data: CalculateDistanceResponseData;
    }>('/api/v1/quote-calculator/calculate-quote', payload);
    return response.data;
  },

  /**
   * Calculate full quote with all enhancements (100% Laravel parity)
   * Returns: forward/return routes, tolls, state info, overweight, county, weather, pricing
   * Uses extended timeout (120s) due to distance calculations and toll service calls
   */
  calculateFullRoute: async (
    payload: IFullRouteCalculationPayload,
  ): Promise<QuoteApiResponse> => {
    const response = await apiClient.post<{
      success: boolean;
      message?: string;
      data: QuoteApiResponse;
    }>('/api/v1/quote-calculator/calculate-quote', payload, {
      timeout: API_TIMEOUT.EXTENDED,
    });
    return response.data;
  },

  // Saving a quote uses POST /quotes (useCreateQuoteMutation); the old
  // /quote-calculator/save route does not exist.

  /**
   * Fetch accessorial charges from API
   */
  getAccessorialCharges: async () => {
    const response = await apiClient.get<{
      success: boolean;
      message: string;
      data: {
        data: Array<{
          id: string;
          name: string;
          amount: string | number;
          isDefault?: boolean;
        }>;
        nextCursor?: string | null;
      };
    }>('/api/v1/accessorial-charges');
    return response.data.data.map((charge) => ({
      id: charge.id,
      name: charge.name,
      amount: Number(charge.amount),
      isDefault: charge.isDefault ?? false,
    }));
  },
};
