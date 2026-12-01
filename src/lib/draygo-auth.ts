// Sign-in to the Draygo API from the public website, with the API's existing auth endpoints
// (draygo-mono-repo/apps/api/src/auth): POST /auth/login, POST /auth/2fa/verify,
// POST /auth/refresh, POST /auth/logout. The session lives in this browser only.
"use client";
import { DRAYGO_API_URL } from "@/lib/load-board-api";
import { SITE_API_URL, isGuestPath } from "@/lib/site-api-url";
import { phoneToken } from "@/lib/phone-verification";

/**
 * Where a call goes: with a session, the Draygo API as the user; without one, the site API
 * (server/site-api.mjs, a service account like DrayageRate's) for the paths it serves.
 */
function target(path: string, token: string | undefined): { url: string; guestHeaders: Record<string, string> } {
  if (token || !isGuestPath(path)) return { url: `${DRAYGO_API_URL}${path}`, guestHeaders: {} };
  const pt = phoneToken();
  return { url: `${SITE_API_URL}${path}`, guestHeaders: pt ? { "x-verification-token": pt } : {} };
}

export interface DraygoUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}

interface Session {
  accessToken: string;
  refreshToken: string;
  /** ms since epoch */
  expiresAt: number;
  user: DraygoUser | null;
}

const KEY = "draygo.session.v1";
const EVENT = "draygo-session";

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

function read(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function write(session: Session | null) {
  try {
    if (session) localStorage.setItem(KEY, JSON.stringify(session));
    else localStorage.removeItem(KEY);
  } catch {
    // storage blocked (private mode): the session lasts for this page only
  }
  window.dispatchEvent(new Event(EVENT));
}

export function currentUser(): DraygoUser | null {
  return read()?.user ?? null;
}

export function isSignedIn(): boolean {
  return !!read()?.accessToken;
}

/** Re-render when the user signs in or out (also in other tabs). */
export function onSessionChange(cb: () => void): () => void {
  const storage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", storage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", storage);
  };
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${DRAYGO_API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", "X-Device-Name": "draygo.net website" },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as { message?: string | string[]; data?: T };
  if (!res.ok) {
    const msg = Array.isArray(json.message) ? json.message.join(", ") : json.message;
    throw new ApiError(msg || `Request failed (${res.status})`, res.status);
  }
  return json.data as T;
}

type LoginData = {
  mfaRequired?: boolean;
  mfaToken?: string;
  mfaSetupRequired?: boolean;
  accessToken?: string;
  refreshToken?: string;
  expiresIn?: number;
  user?: DraygoUser;
};

function store(d: LoginData) {
  if (!d.accessToken || !d.refreshToken) throw new ApiError("Sign-in did not return a session", 500);
  if (d.mfaSetupRequired) throw new ApiError("Set up two-factor authentication in the Draygo dashboard first, then sign in here.", 403);
  write({
    accessToken: d.accessToken,
    refreshToken: d.refreshToken,
    expiresAt: Date.now() + (d.expiresIn ?? 900) * 1000,
    user: d.user ? { id: d.user.id, email: d.user.email, firstName: d.user.firstName, lastName: d.user.lastName } : read()?.user ?? null,
  });
}

/** Step 1. Returns an mfaToken when the account has two-factor authentication on. */
export async function signIn(email: string, password: string): Promise<{ mfaToken: string } | null> {
  const d = await post<LoginData>("/auth/login", { email, password, deviceName: "draygo.net website" });
  if (d.mfaRequired && d.mfaToken) return { mfaToken: d.mfaToken };
  store(d);
  return null;
}

/** Step 2 (two-factor accounts): the 6-digit code from the authenticator app. */
export async function verifySecondFactor(mfaToken: string, code: string): Promise<void> {
  store(await post<LoginData>("/auth/2fa/verify", { mfaToken, code }));
}

let refreshing: Promise<boolean> | null = null;
async function refresh(): Promise<boolean> {
  const s = read();
  if (!s?.refreshToken) return false;
  refreshing ??= post<LoginData>("/auth/refresh", { refreshToken: s.refreshToken })
    .then((d) => { store({ ...d, user: s.user ?? undefined }); return true; })
    .catch(() => { write(null); return false; })
    .finally(() => { refreshing = null; });
  return refreshing;
}

export async function signOut(): Promise<void> {
  const s = read();
  write(null);
  if (s?.accessToken) {
    await fetch(`${DRAYGO_API_URL}/auth/logout`, {
      method: "POST",
      headers: { Authorization: `Bearer ${s.accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: s.refreshToken }),
    }).catch(() => undefined);
  }
}

/**
 * Calls the Draygo API (path after /api/v1) as the signed-in user. Unwraps { data }.
 * On 401 it refreshes the session once and retries; still 401 = signed out.
 */
export async function api<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const s = read();
  if (s && s.expiresAt - Date.now() < 30_000) await refresh();
  const token = read()?.accessToken;
  const { url, guestHeaders } = target(path, token);
  const res = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : guestHeaders),
      ...(init.headers ?? {}),
    },
  });
  if (res.status === 401 && retry && token && (await refresh())) return api<T>(path, init, false);
  const json = (await res.json().catch(() => ({}))) as { message?: string | string[]; data?: T };
  if (!res.ok) {
    if (res.status === 401) write(null);
    const msg = Array.isArray(json.message) ? json.message.join(", ") : json.message;
    throw new ApiError(msg || `Request failed (${res.status})`, res.status);
  }
  return json.data as T;
}

/**
 * Same session handling as `api` (bearer token, one refresh on 401) but returns the raw Response,
 * for callers that need the full envelope, error bodies or a file (the ported dashboard client).
 */
export async function apiRaw(path: string, init: RequestInit = {}, retry = true): Promise<Response> {
  const s = read();
  if (s && s.expiresAt - Date.now() < 30_000) await refresh();
  const token = read()?.accessToken;
  const { url, guestHeaders } = target(path, token);
  const res = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : guestHeaders),
      ...(init.headers ?? {}),
    },
  });
  if (res.status === 401 && retry && token && (await refresh())) return apiRaw(path, init, false);
  if (res.status === 401 && token) write(null);
  return res;
}

/** The current access token (for the live-position socket), or null when signed out. */
export function accessToken(): string | null {
  return read()?.accessToken ?? null;
}

/** Refreshes the session once (single flight). Resolves false when the session is gone. */
export function refreshSession(): Promise<boolean> {
  return refresh();
}
