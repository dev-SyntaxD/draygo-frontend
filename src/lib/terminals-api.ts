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
    countryCode?: string | null;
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

/**
 * The website shows US port terminals only. The terminal list has ports worldwide; a terminal
 * counts as US when its location's country code is "US" (every untagged terminal is a foreign
 * port or a "All other … ports" bucket).
 */
export const isUsTerminal = (t: { location?: { countryCode?: string | null } | null }) =>
  (t.location?.countryCode ?? "").toUpperCase() === "US";

// The unfiltered (US) list is the same for every visitor: fetch it once per page load.
let allTerminals: Promise<PublicTerminal[]> | null = null;

/** GET /terminal pages are at most 100; the US terminals are spread over all of them. */
const PAGE = 100;
const MAX_PAGES = 20;

async function page(search: string, signal?: AbortSignal, cursor?: string) {
  const params = new URLSearchParams({ limit: String(PAGE), sortBy: "name", sortOrder: "asc" });
  if (search) params.set("search", search);
  if (cursor) params.set("cursor", cursor);
  // apiRaw sends the visitor's session when there is one, so the list works for signed-in users
  // even where GET /terminal is not public yet.
  const res = await apiRaw(`/terminal?${params}`, { signal });
  if (!res.ok) throw new Error(`Terminals request failed (${res.status})`);
  const body = await res.json();
  const list: PublicTerminal[] = body?.data?.data ?? [];
  return {
    list: list.filter((t) => t.status !== false && isUsTerminal(t)),
    next: (body?.data?.hasMore && body?.data?.nextCursor) || null,
  };
}

async function request(search: string, limit: number, signal?: AbortSignal): Promise<PublicTerminal[]> {
  return (await page(search, signal)).list.slice(0, limit);
}

async function requestAll(): Promise<PublicTerminal[]> {
  const out: PublicTerminal[] = [];
  let cursor: string | undefined;
  for (let i = 0; i < MAX_PAGES; i++) {
    const { list, next } = await page("", undefined, cursor);
    out.push(...list);
    if (!next) break;
    cursor = next;
  }
  return out;
}

/** US terminals matching `search` (name, code, operator, city, state), best match first. Empty = all US, A-Z. */
export function fetchTerminals(search = "", signal?: AbortSignal, limit = 20): Promise<PublicTerminal[]> {
  const q = search.trim();
  if (q) return request(q, limit, signal);
  allTerminals ??= requestAll().catch((e) => {
    allTerminals = null; // try again next time
    throw e;
  });
  return allTerminals;
}
