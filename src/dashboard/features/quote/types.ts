export enum ShipmentTypeEnum {
  IMPORT = 'import',
  EXPORT = 'export',
  EMPTY = 'empty',
  STREET_TURN = 'street_turn',
  PORT_TO_PORT = 'port_to_port',
}

export enum TripTypeEnum {
  ONE = 'one',
  ROUND = 'round',
}

export enum SurchargeTypeEnum {
  PERCENT = 'percent',
  PERMILE = 'permile',
  FIXED = 'fixed',
  NONE = 'none',
}

export interface Quote {
  id: string;
  quoteNumber: string | null;
  reference?: string | null;
  createdById: string;
  createdByUser?: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
  } | null;
  terminalTypeId?: string | null;
  terminalId?: string | null;
  terminal?: {
    id: string;
    name: string;
  } | null;
  containerTypeId?: string | null;

  shipmentType?: ShipmentTypeEnum | null;
  weightLbs?: number | null;
  tripType?: TripTypeEnum | null;
  surchargeMode?: SurchargeTypeEnum | null;

  deliveryAddress?: string | null;
  deliveryLatitude?: number | null;
  deliveryLongitude?: number | null;
  state?: string | null;
  country?: string | null;
  county?: string | null;

  oneWayDistanceMiles?: number | null;
  chargeableDistanceMiles?: number | null;
  estimatedTimeMinutes?: number | null;

  containerMultiplierLabel?: string | null;
  containerTypeMultiplier?: number | null;

  baseFare?: number | null;
  distanceFee?: number | null;

  fuelPrice?: number | null;
  fuelGallons?: number | null;
  fuelCost?: number | null;
  fuelSurchargeMode?: SurchargeTypeEnum | null;
  fuelSurchargeAmount?: number | null;
  fuelSurchargePercent?: number | null;

  congestionFee?: number | null;
  countyCongestion?: number | null;
  countyDrayageFee?: number | null;
  regionAdditionalDrayage?: number | null;
  tollFee?: number | null;

  loadBoardFee?: number | null;
  chassisFee?: number | null;
  prePullFee?: number | null;
  smartContractFee?: number | null;

  accessorialChargesTotal?: number | null;
  subtotal?: number | null;
  quotedAmount: number;

  validUntil?: string | null;
  status: 'DRAFT' | 'PENDING' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
  createdAt: string;
  updatedAt: string;
}

export interface QuotesQueryResponse {
  success: boolean;
  message: string;
  data: {
    data: Quote[];
    nextCursor: string | null;
    prevCursor: string | null;
    hasMore: boolean;
    total: number;
  };
}

export interface CreateQuotePayload {
  shipmentType: string | ShipmentTypeEnum;
  terminalTypeId: string;
  terminalId?: string;
  containerTypeId?: string;
  weight?: string;
  tripType: string | TripTypeEnum;
  surchargeMode: string | SurchargeTypeEnum;
  deliveryAddress: string;
  deliveryLatitude?: number;
  deliveryLongitude?: number;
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
  fuelSurchargeMode: string | SurchargeTypeEnum;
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
  status?: 'DRAFT' | 'PENDING' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
}

export interface UpdateQuotePayload {
  status?: 'DRAFT' | 'PENDING' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
  quotedAmount?: number;
}
