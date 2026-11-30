"use client";
// The website's one login form: email + password, then the authenticator code when the account
// has two-factor authentication. Used by the /login page, RequireAuth and inline panels.
import { useState } from "react";
import Link from "next/link";
import { ApiError } from "@/lib/draygo-auth";
import { getRegisterUrl } from "@/lib/site";
import { useAuth } from "./AuthProvider";

const C = { bg: "#0f172a", surface: "#1a202c", border: "#2d3748", text: "#f1f5f9", muted: "#94a3b8", primary: "#fc0b05" };
const input = "w-full rounded-md border px-3 py-2.5 text-sm outline-none focus:border-[#94a3b8]";
const inputStyle = { background: C.bg, borderColor: C.border, color: C.text };

export function LoginForm({ onSuccess, idPrefix = "login" }: { onSuccess?: () => void; idPrefix?: string }) {
  const { signIn, verifySecondFactor } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mfaToken) {
        await verifySecondFactor(mfaToken, code.trim());
        onSuccess?.();
      } else {
        const challenge = await signIn(email.trim(), password);
        if (challenge) setMfaToken(challenge.mfaToken);
        else onSuccess?.();
      }
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401 ? (mfaToken ? "That code is not valid. Try again." : "Wrong email or password.")
        : err instanceof ApiError && err.status === 429 ? "Too many attempts. Wait a minute and try again."
        : err instanceof Error ? err.message : "Sign-in failed.",
      );
    } finally {
      setBusy(false);
    }
  };

  const id = (name: string) => `${idPrefix}-${name}`;
  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      {mfaToken ? (
        <div>
          <label htmlFor={id("code")} className="mb-1 block text-xs" style={{ color: C.muted }}>Code from your authenticator app</label>
          <input id={id("code")} value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" autoFocus className={input} style={inputStyle} />
        </div>
      ) : (
        <>
          <div>
            <label htmlFor={id("email")} className="mb-1 block text-xs" style={{ color: C.muted }}>Email</label>
            <input id={id("email")} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={input} style={inputStyle} />
          </div>
          <div>
            <label htmlFor={id("password")} className="mb-1 block text-xs" style={{ color: C.muted }}>Password</label>
            <input id={id("password")} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className={input} style={inputStyle} />
          </div>
        </>
      )}
      {error && <p role="alert" className="text-xs text-[#f87171]">{error}</p>}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button type="submit" disabled={busy || (mfaToken ? !code.trim() : !email.trim() || !password)}
          className="rounded-md px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-50" style={{ background: C.primary }}>
          {busy ? "Signing in…" : mfaToken ? "Verify" : "Sign in"}
        </button>
        {mfaToken ? (
          <button type="button" onClick={() => { setMfaToken(null); setCode(""); }} className="text-sm hover:underline" style={{ color: C.muted }}>Back</button>
        ) : (
          <Link href={getRegisterUrl()} className="text-sm hover:underline" style={{ color: C.muted }}>No account? Sign up free</Link>
        )}
      </div>
    </form>
  );
}
