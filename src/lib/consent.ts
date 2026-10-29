// Cookie-consent state. Stored in a first-party cookie so a future server/proxy can read it too.
// Gate any non-essential script (analytics, ads pixels) on hasConsent("analytics" | "marketing").

export type ConsentCategory = "analytics" | "marketing";
export type Consent = { necessary: true; analytics: boolean; marketing: boolean; ts: number; v: number };

export const CONSENT_COOKIE = "draygo_consent";
export const CONSENT_EVENT = "draygo:consent-change";
export const OPEN_CONSENT_EVENT = "draygo:consent-open";
// Bump when categories change so everyone is asked again.
const CONSENT_VERSION = 1;
const MAX_AGE = 60 * 60 * 24 * 180; // 180 days

export function readConsent(): Consent | null {
  if (typeof document === "undefined") return null;
  const raw = document.cookie.split("; ").find((c) => c.startsWith(`${CONSENT_COOKIE}=`));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(raw.slice(CONSENT_COOKIE.length + 1)));
    if (parsed?.v !== CONSENT_VERSION) return null;
    return { necessary: true, analytics: !!parsed.analytics, marketing: !!parsed.marketing, ts: Number(parsed.ts) || 0, v: CONSENT_VERSION };
  } catch {
    return null;
  }
}

export function saveConsent(choice: { analytics: boolean; marketing: boolean }): Consent {
  const consent: Consent = { necessary: true, analytics: choice.analytics, marketing: choice.marketing, ts: Date.now(), v: CONSENT_VERSION };
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${encodeURIComponent(JSON.stringify(consent))}; Max-Age=${MAX_AGE}; Path=/; SameSite=Lax${secure}`;
  window.dispatchEvent(new CustomEvent<Consent>(CONSENT_EVENT, { detail: consent }));
  return consent;
}

export function hasConsent(category: ConsentCategory): boolean {
  return !!readConsent()?.[category];
}

// Re-open the banner (e.g. from a "Cookie settings" link).
export function openConsentSettings() {
  window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));
}
