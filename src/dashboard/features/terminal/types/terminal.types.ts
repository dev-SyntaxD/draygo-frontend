import type { ApiResponse } from '@/dashboard/types/shared-types';

/** Stored in Traccar (the terminal keeps only `geofenceId`). Radius is in meters. */
export type TerminalGeofence =
  | { type: 'circle'; latitude: number; longitude: number; radius: number }
  | { type: 'polygon'; points: Array<{ latitude: number; longitude: number }> };

export interface Terminal {
  id: string;
  uuid?: string;
  name: string;
  code: string;
  portId: string | null;
  operator: string | null;
  capacity?: {
    capacity: number | null;
    hasContainerCrane: boolean;
    containers: number | null;
    grossTonnageValue: string | null;
    grossTonnageMultiplier: string | null;
    grossTonnageUnit: string | null;
  } | null;
  status: boolean;
  geofenceId?: number | null;
  createdAt: string;
  updatedAt: string;
  location?: {
    address: string | null;
    city: string | null;
    state: string | null;
    stateName: string | null;
    countryCode: string | null;
    country: string | null;
    latitude: string | null;
    longitude: string | null;
    zip: string | null;
  } | null;
  contact?: {
    phone: string | null;
    email: string | null;
    website: string | null;
  } | null;
  socialProfile?: {
    instagram: string | null;
    facebook: string | null;
    twitter: string | null;
  } | null;
  createdByUser?: {
    id: string;
    firstName: string | null;
    lastName: string | null;
  } | null;
  categories?: string[];
}

export interface CreateTerminalInput {
  name: string;
  code: string;
  portId?: number;
  operator?: string;
  capacity?: number;
  hasContainerCrane?: boolean;
  status?: boolean;
  phone?: string;
  email?: string;
  website?: string;
  address?: string;
  city?: string;
  state?: string;
  stateName?: string;
  zip?: string;
  countryCode?: string;
  country?: string;
  latitude?: string;
  longitude?: string;
  instagram?: string;
  facebook?: string;
  twitter?: string;
  categoryIds?: number[];
  /** Omit to keep the current geofence; null deletes it. */
  geofence?: TerminalGeofence | null;
}

export interface UpdateTerminalInput {
  name?: string;
  code?: string;
  portId?: number;
  operator?: string;
  capacity?: number;
  hasContainerCrane?: boolean;
  status?: boolean;
  phone?: string;
  email?: string;
  website?: string;
  address?: string;
  city?: string;
  state?: string;
  stateName?: string;
  zip?: string;
  countryCode?: string;
  country?: string;
  latitude?: string;
  longitude?: string;
  instagram?: string;
  facebook?: string;
  twitter?: string;
  categoryIds?: number[];
  /** Omit to keep the current geofence; null deletes it. */
  geofence?: TerminalGeofence | null;
}

export type TerminalResponse = ApiResponse<Terminal>;

export type TerminalGeofenceResponse = ApiResponse<TerminalGeofence | null>;

export type TerminalsListResponse = ApiResponse<{
  data: Terminal[];
  nextCursor: string | null;
  prevCursor: string | null;
  hasMore: boolean;
  total: number;
}>;
