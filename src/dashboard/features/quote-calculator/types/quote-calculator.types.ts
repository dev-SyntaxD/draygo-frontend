import type { ApiResponse } from '@/dashboard/types/shared-types';

export type ShipmentType =
  | 'import'
  | 'export'
  | 'empty'
  | 'street_turn'
  | 'port_to_port';

export type TripType = 'one' | 'round';

export type FuelSurchargeMode = 'percent' | 'permile' | 'fixed' | 'none';

export interface WeatherForecastDay {
  date: string;
  temperature: number;
  minTemp: number;
  maxTemp: number;
  feelsLike: number;
  condition: string;
  humidity?: number;
  windSpeed?: string;
}

export interface CurrentWeather {
  temp: number;
  condition: string;
  minTemp: number;
  maxTemp: number;
  feelsLike: number;
  wind: string;
  humidity: number;
}

export interface WeatherInfo {
  current?: CurrentWeather;
  forecast?: WeatherForecastDay[];
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Terminal {
  value: string;
  label: string;
}

export interface AccessorialCharge {
  id: string;
  name: string;
  amount: number;
  isDefault?: boolean;
}

export interface QuoteCalculatorFormState {
  shipmentType: ShipmentType;
  terminal: string;
  address: string;
  miles: number;
  tripType: TripType;
  fuelSurchargeMode: FuelSurchargeMode;
  selectedCharges: AccessorialCharge[];
  overrideReason: string;
}

export interface QuoteCalculatorCalculations {
  baseRate: number;
  distanceFee: number;
  distance?: number;
  fuelGallons?: number;
  estimatedTimeMinutes?: number;
  fuelSurchargePercent?: number;
  fuelCost?: number;
  containerMultiplier: number;
  fuelSurcharge: number;
  fuelSurchargeBreakdown?: SurchargeBreakdown;
  fuelPrice?: number;
  tolls: number;
  tollsTransponder?: number;
  tollsPersonalized?: number;
  forwardTolls?: number;
  returnTolls?: number;
  congestionFee?: number;
  countyCongestion?: number;
  portCongestion?: number;
  chassisCharges?: number;
  prePull?: number;
  smartContractFee?: number;
  overweight?: number;
  reefer?: number;
  storage?: number;
  subtotal: number;
  accessorialTotal: number;
  estimatedTotal: number;
  /** Load Board price (base + the pickup state's board add-on) plus accessorials. */
  loadBoardTotal?: number;
  /** Driver Express price (base + the pickup state's express add-on) plus accessorials. */
  driverExpressTotal?: number;
  quoteNumber: string;
  drayageTerminal?: number;
  drayageCounty?: number;
  drayageRegion?: number;
  weather?: WeatherInfo;
}

export interface CalculateDistanceRequest {
  terminalId: string;
  deliveryAddress: string;
}

export interface SurchargeBreakdown {
  type: FuelSurchargeMode;
  amount: number;
}

export interface CalculateDistance {
  terminalId: string;
  terminalName: string;
  pickupAddress?: string;
  deliveryAddress: string;
  distance: number;
  fuelGallons?: number;
  estimatedTimeSeconds?: number;
  estimatedTimeMinutes?: number;
  fuelPrice?: number;
  fuelSurchargePercent?: number;
  baseFare: number;
  distanceFee: number;
  fuelCost?: number;
  containerMultiplier: number;
  containerMultiplierLabel?: string;
  fuelSurcharge?: SurchargeBreakdown;
  tolls: number;
  congestionFee?: number;
  countyCongestion?: number;
  chassisCharges?: number;
  prePull?: number;
  smartContractFee?: number;
  overweight?: number;
  reefer?: number;
  storage?: number;
  subtotal: number;
  totalCost: number;
  terminalCoordinates: Coordinates;
  deliveryCoordinates: Coordinates;
}
export type CalculateDistanceResponse = ApiResponse<CalculateDistance>;
export type CalculateDistanceResponseData = CalculateDistance;

export const SHIPMENT_TYPE_OPTIONS = [
  { value: 'import' as const, label: 'Import' },
  { value: 'export' as const, label: 'Export' },
  { value: 'empty' as const, label: 'Empty' },
  { value: 'street_turn' as const, label: 'Street Turn' },
  { value: 'port_to_port' as const, label: 'Port→Port' },
] as const;

export const TRIP_TYPE_OPTIONS = [
  { value: 'one' as const, label: 'One-way' },
  { value: 'round' as const, label: 'Round-trip' },
] as const;

export const FUEL_SURCHARGE_MODE_OPTIONS = [
  { value: 'percent' as const, label: '% Linehaul' },
  { value: 'permile' as const, label: '$ / Mile' },
  { value: 'fixed' as const, label: 'Fixed $' },
  { value: 'none' as const, label: 'None' },
] as const;

export interface ExportPdfPayload {
  quoteNumber: string;
  shipmentType: string;
  terminalName: string;
  deliveryAddress: string;
  distance: number;
  tripType: string;
  fuelSurchargeMode: string;
  estimatedTimeMinutes?: number;
  calculations: {
    baseRate: number;
    distanceFee: number;
    containerMultiplier: number;
    fuelPrice: number;
    fuelSurcharge: number;
    tolls: number;
    forwardTolls?: number;
    returnTolls?: number;
    chassisCharges?: number;
    prePull?: number;
    portCongestion?: number;
    smartContractFee?: number;
    overweight?: number;
    reefer?: number;
    storage?: number;
    subtotal: number;
    accessorialTotal: number;
    estimatedTotal: number;
  };
  selectedCharges?: Array<{ name: string; amount: number }>;
  validityDays?: number;
}
