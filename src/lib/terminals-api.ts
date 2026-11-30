import { apiRaw } from "@/lib/draygo-auth";

// GET /terminal (public, so no sign-in needed; the session is sent when there is one): the terminals managed in the Draygo dashboard.
// The response is { data: { data: Terminal[], nextCursor, hasMore, total } }.
export type PublicTerminal = {
  id: string;
  code: string;
  name: string;
  operator: string | null;
  status: boolean;
  location?: {
    city: string | null;
    state: string | null;
    stateName: string | null;
    timezone: string | null;
    latitude?: string | number | null;
    longitude?: string | number | null;
  } | null;
};

/** [lat, lng] of a terminal, or null when the API has no (valid) coordinates for it. */
export function terminalCoords(t: PublicTerminal): { latitude: number; longitude: number } | null {
  const lat = Number(t.location?.latitude);
  const lng = Number(t.location?.longitude);
  if (t.location?.latitude == null || t.location?.longitude == null) return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) return null;
  return { latitude: lat, longitude: lng };
}

/** "Long Beach, CA" for a terminal, or "" when the API has no location for it. */
export const terminalCity = (t: PublicTerminal) =>
  [t.location?.city, t.location?.state].filter(Boolean).join(", ");

// The unfiltered list is the same for every visitor: fetch it once per page load.
let allTerminals: Promise<PublicTerminal[]> | null = null;

async function request(search: string, limit: number, signal?: AbortSignal): Promise<PublicTerminal[]> {
  const params = new URLSearchParams({ limit: String(limit), sortBy: "name", sortOrder: "asc" });
  if (search) params.set("search", search);
  // apiRaw sends the visitor's session when there is one, so the list works for signed-in users
  // even where GET /terminal is not public yet.
  const res = await apiRaw(`/terminal?${params}`, { signal });
  if (!res.ok) throw new Error(`Terminals request failed (${res.status})`);
  const body = await res.json();
  const list: PublicTerminal[] = body?.data?.data ?? [];
  return list.filter((t) => t.status !== false);
}

/** Terminals matching `search` (name, code, operator, city, state), best match first. Empty = all, A-Z. */
export function fetchTerminals(search = "", signal?: AbortSignal, limit = 20): Promise<PublicTerminal[]> {
  const q = search.trim();
  if (q) return request(q, limit, signal);
  allTerminals ??= request("", 100).catch((e) => {
    allTerminals = null; // try again next time
    throw e;
  });
  return allTerminals;
}
