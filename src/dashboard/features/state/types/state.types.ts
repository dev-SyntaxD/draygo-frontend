import type { ApiResponse } from '@/dashboard/types/shared-types';

export interface StateCard {
  name: string;
  id: string;
  state: string;
  abbr?: string;
  countryId: string;
  cityCount?: number;
  image?: string;
  enabled?: boolean;
  createdAt: string;
}

export interface State {
  id: string;
  state: string;
  abbr?: string;
  capital?: string;
  coordinates?: string;
  enabled?: boolean;
  image?: string;
  countryId: string;
  country?: { id: string; countryName?: string; name?: string };
  cityCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface StateInput {
  state: string;
  abbr?: string;
  capital?: string;
  coordinates?: string;
  enabled?: boolean;
  image?: string;
  countryId: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: Record<string, string[]>;
}

export type GetStatesResponse = ApiResponse<{
  data: StateCard[];
  nextCursor?: string | null;
  prevCursor?: string | null;
  hasMore: boolean;
  total: number;
}>;

export type GetStateResponse = ApiResponse<State>;
export type CreateStateResponse = ApiResponse<State>;
export type UpdateStateResponse = ApiResponse<State>;
export type DeleteStateResponse = ApiResponse<{ id: string }>;
export type UpdateStateStatusResponse = ApiResponse<{ id: string; enabled: boolean }>;

export interface StatesResponse {
  success: boolean;
  message: string;
  data: {
    data: State[];
    total: number;
    skip: number;
    take: number;
  };
}

export interface StateResponse {
  success: boolean;
  message: string;
  data: State;
}
