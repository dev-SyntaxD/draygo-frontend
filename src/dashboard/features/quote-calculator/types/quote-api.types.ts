// Quote API response types (shared by the calculator form, API client and breakdown).
export interface WeatherData {
  temp: number;
  maxTemp: number;
  minTemp: number;
  humidity: number;
  wind: string;
  condition: string;
  feelsLike: number;
}

export interface PricingData {
  finalDistance?: number;
  finalGallons?: number;
  surchargePercent?: number;
  drayagePrice?: number;
  gasPrice?: number;
  finalFuelCosts?: number;
  surchargeCalculated?: number;
  /** Fuel $ in the base rate for this trip; base diesel = this * 6 / miles. */
  includedFuelDollars?: number;
  /** Diesel $/gal already covered by the base rate (fuel surcharge baseline). */
  baseDieselPrice?: number;
  chassisCharge?: number;
  /** Long-haul fee: flat $150 over 375 miles. */
  prePullCharge?: number;
  layOverCharge?: number;
  portCongestion?: number;
  smartContractFee?: number;
  forwardTolls?: number;
  returnTolls?: number;
  finalTolls?: number;
  cashPlateToll?: number;
  transponderToll?: number;
  finalEstimatedPrice?: number;
  /** Board / Express prices without accessorials. */
  finalEstimatedBoardToday?: number;
  finalEstimatedExpress?: number;
  /** Board / Express totals including accessorialTotal. */
  finalEstimatedPriceBoard?: number;
  finalEstimatedPriceExpress?: number;
  accessorialCharges?: Array<{ id: string; name: string | null; amount: number }>;
  accessorialTotal?: number;
  finalEstimatedPriceDriver?: number;
  stimatedDriverPay?: number;
  drayageTerminal?: number;
  drayageCounty?: number;
  drayageRegion?: number;
  overweightCost?: number;
}

export interface RoutePoint {
  latitude: number;
  longitude: number;
}

export interface TollRate {
  id?: number;
  name?: string;
  exit?: string;
  price?: number;
  type?: string;
  road_name?: string;
  latitude?: number;
  longitude?: number;
  location?: { lat?: number; lng?: number };
}

export interface TollData {
  duration?: number;
  tollRates?: TollRate[];
}

export interface QuoteApiResponse {
  weather?: {
    current?: WeatherData;
  };
  pricing?: PricingData;
  forwardTollData?: TollData;
  returnTollData?: TollData;
  osmStops?: Array<{
    name?: string;
    vendor?: string;
    exit?: string;
    cashRate?: number;
    etcRate?: number;
    latitude?: number;
    longitude?: number;
  }>;
  forward?: {
    points?: RoutePoint[];
  };
  route?: {
    points?: RoutePoint[];
  };
  success?: boolean;
  data?: QuoteApiResponse;
}
