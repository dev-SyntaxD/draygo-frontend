// Typed calls to the existing Draygo API (draygo-mono-repo/apps/api) used by the website's
// tracking and quote pages. Types follow the dashboard's own API clients
// (apps/dashboard/src/features/{container-tracking,vessel-tracking,terminal}).
"use client";
import { api } from "@/lib/draygo-auth";

// ------------------------------------------------------------------ container tracking
// GET /container-tracking/validate, POST /container-tracking, GET /container-tracking/:id
// (permission containerTracking.view or containerTracking.track)

export interface ContainerWatchEvent {
  id: string;
  kind: string;
  description: string;
  location: string | null;
  vesselName: string | null;
  at: string;
  actual: boolean;
}

export interface ContainerWatchDetail {
  id: string;
  containerNumber: string;
  ownerCode: string;
  carrierName: string | null;
  source: "draygo" | "provider" | "manual" | "none";
  vessel: { id: string; name: string; mmsi: string | null } | null;
  vesselName: string | null;
  voyage: string | null;
  job: { id: string; jobNumber: string } | null;
  shipmentStatus: string | null;
  origin: string | null;
  destination: string | null;
  eta: string | null;
  lastCheckedAt: string | null;
  lastError: string | null;
  position: { latitude: number; longitude: number; speed: number | null; course: number | null; at: string | null } | null;
  events: ContainerWatchEvent[];
  liveIssue: "no_vessel" | "no_mmsi" | "no_signal" | null;
  live: {
    live: boolean;
    heading: number | null;
    navStatusLabel: string | null;
    destination: string | null;
    eta: string | null;
    track: { latitude: number; longitude: number; at: string }[];
  } | null;
  providerEnabled: boolean;
}

/** Starts (or reuses) tracking of a container for the signed-in user and returns its details. */
export const trackContainer = (containerNumber: string) =>
  api<ContainerWatchDetail>("/container-tracking", { method: "POST", body: JSON.stringify({ containerNumber }) });

// ------------------------------------------------------------------ vessel tracking
// GET /vessel-tracking/vessels?search=, GET /vessel-tracking/vessels/:id?hours=
// (permission vessel-tracking.view or vessel.view)

export interface TrackedVessel {
  id: string;
  name: string;
  imoNumber: string | null;
  mmsi: string | null;
  live: boolean;
  latitude: number | null;
  longitude: number | null;
  speed: number | null;
  course: number | null;
  heading: number | null;
  navStatus: number | null;
  navStatusLabel: string | null;
  destination: string | null;
  eta: string | null;
  lastPositionAt: string | null;
  openJobs: number;
}

export interface VesselDetail extends TrackedVessel {
  track: { latitude: number; longitude: number; speed: number | null; at: string }[];
  events: { id: string; type: string; detail: string | null; latitude: number | null; longitude: number | null; at: string }[];
  jobs: { id: string; jobNumber: string; containerNumber: string | null; status: string; pickupAddress: string | null }[];
}

export const searchVessels = (search: string) =>
  api<TrackedVessel[]>(`/vessel-tracking/vessels?search=${encodeURIComponent(search)}`);

export const vesselDetail = (id: string, hours = 48) =>
  api<VesselDetail>(`/vessel-tracking/vessels/${encodeURIComponent(id)}?hours=${hours}`);

// ------------------------------------------------------------------ quote
// GET /terminal?search= (terminal.view), GET /geo/autocomplete?text= (any signed-in user),
// POST /quote-calculator/calculate-distance (public).

export interface ApiTerminal {
  id: string;
  name: string;
  code: string;
  operator: string | null;
  location?: {
    address: string | null;
    city: string | null;
    state: string | null;
    latitude: string | null;
    longitude: string | null;
  } | null;
}

export async function searchTerminals(search: string): Promise<ApiTerminal[]> {
  const params = new URLSearchParams({ limit: "20", sortBy: "name", sortOrder: "asc" });
  if (search.trim()) params.set("search", search.trim());
  const res = await api<ApiTerminal[] | { data: ApiTerminal[] }>(`/terminal?${params}`);
  return Array.isArray(res) ? res : res.data ?? [];
}

export interface AddressSuggestion {
  label: string;
  address: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  lat: number;
  lng: number;
}

export const addressSuggestions = (text: string) =>
  api<AddressSuggestion[]>(`/geo/autocomplete?text=${encodeURIComponent(text)}&limit=6`);

export interface ApiQuote {
  terminalId: string;
  terminalName: string;
  deliveryAddress: string;
  distance: number;
  fuelPrice?: number;
  fuelSurchargePercent?: number;
  baseFare: number;
  distanceFee: number;
  containerMultiplier: number;
  containerMultiplierLabel?: string;
  fuelSurcharge?: { type: "percent" | "permile" | "fixed" | "none"; amount: number };
  tolls: number;
  congestionFee: number;
  countyCongestion: number;
  chassisCharges?: number;
  prePull?: number;
  overweight?: number;
  reefer?: number;
  storage?: number;
  subtotal: number;
  totalCost: number;
  terminalCoordinates: { latitude: number; longitude: number };
  deliveryCoordinates: { latitude: number; longitude: number };
}

export const calculateQuote = (input: {
  terminalId: string;
  deliveryAddress: string;
  deliveryLatitude: number;
  deliveryLongitude: number;
  shipmentType: string;
  tripType: "one" | "round";
  state?: string;
  country?: string;
}) => api<ApiQuote>("/quote-calculator/calculate-distance", { method: "POST", body: JSON.stringify(input) });

/** Terminal addresses sometimes have street and city swapped; show the street-looking one. */
export function terminalPlace(t: ApiTerminal): string {
  const a = t.location?.address ?? "";
  const c = t.location?.city ?? "";
  const street = /\d/.test(c) && !/\d/.test(a) ? c : a || c;
  return [street, t.location?.state].filter(Boolean).join(street.includes(t.location?.state ?? "@@") ? "" : ", ");
}
