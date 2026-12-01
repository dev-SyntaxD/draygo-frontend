"use client";
// Phone verification for instant quotes without a Draygo login, as on DrayageRate: the site API
// (server/site-api.mjs, /svc/verification/*) texts a 6-digit code with Twilio Verify and, once it
// is checked, returns a signed token valid 24 h. Quotes send it in `x-verification-token`.
import { SITE_API_URL } from "@/lib/site-api-url";

const KEY = "draygo.phone-verification.v1";

type Stored = { token: string; expiresAt: number };

export function phoneToken(): string | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null") as Stored | null;
    return s && s.expiresAt - Date.now() > 60_000 ? s.token : null;
  } catch {
    return null;
  }
}

export function clearPhoneToken() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

async function call<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${SITE_API_URL}/verification/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as { message?: string; data?: T };
  if (!res.ok) throw new Error(json.message || `Request failed (${res.status})`);
  return json.data as T;
}

export const verificationApi = {
  /** Texts a code to a US mobile number. */
  send: (phone: string) => call<{ to: string }>("send", { phone }),
  /** Checks the code; on success the token is kept for 24 h. */
  check: async (phone: string, code: string) => {
    const d = await call<{ token: string; expiresIn: number }>("check", { phone, code });
    try {
      localStorage.setItem(KEY, JSON.stringify({ token: d.token, expiresAt: Date.now() + d.expiresIn * 1000 }));
    } catch {
      // storage blocked: the token is still returned for this request
    }
    return d.token;
  },
};
