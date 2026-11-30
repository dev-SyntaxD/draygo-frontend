// Base-path-aware asset URL (for <img>/<video>/CSS backgrounds under the preview subpath).
export const BASE = process.env.NEXT_PUBLIC_BASE || "";
export const asset = (p: string) => `${BASE}${p}`;

export const DASHBOARD_BASE_URL = (
  process.env.NEXT_PUBLIC_DASHBOARD_BASE_URL ||
  process.env.DASHBOARD_BASE_URL ||
  "https://draygo.io"
).replace(/\/+$/, "");

// Store listings (the env vars can override them). Badges render as "coming soon" when empty.
export const APP_STORE_URL =
  process.env.NEXT_PUBLIC_APP_STORE_URL || "https://apps.apple.com/us/app/draygo-shipper/id6828002884";
export const PLAY_STORE_URL =
  process.env.NEXT_PUBLIC_PLAY_STORE_URL || "https://play.google.com/store/apps/developer?id=Nelson+Buldier";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://draygo.net").replace(/\/+$/, "");
export const CONTACT_EMAIL = "info@draygo.net";
// Web3Forms access key (public by design); submissions are emailed to CONTACT_EMAIL.
export const WEB3FORMS_KEY = "70a957d6-a4a7-44b0-a150-3e0f166f8100";

// The dashboard's role slugs are singular (/carrier/register); the marketing routes use /carriers.
// Only these three have a role-specific sign-up flow; everyone else (drivers) uses /register.
const DASHBOARD_ROLE_SLUG: Record<string, string> = { shipper: "shipper", broker: "broker", carrier: "carrier", carriers: "carrier" };

export function getLoginUrl(role?: string) {
  const slug = role && DASHBOARD_ROLE_SLUG[role];
  if (slug) {
    return `${DASHBOARD_BASE_URL}/login?role=${encodeURIComponent(slug)}`;
  }
  return `${DASHBOARD_BASE_URL}/login`;
}

export function getRegisterUrl(role?: string) {
  const slug = role && DASHBOARD_ROLE_SLUG[role];
  if (slug) {
    return `${DASHBOARD_BASE_URL}/${slug}/register`;
  }
  return `${DASHBOARD_BASE_URL}/register`;
}

// Signed-in help inside the dashboard (tickets with chat and attachments; guides).
export const SUPPORT_CENTER_URL = `${DASHBOARD_BASE_URL}/dashboard/support-center`;
export const HELP_CENTER_URL = `${DASHBOARD_BASE_URL}/dashboard/help-center`;
