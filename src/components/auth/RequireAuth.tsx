"use client";
// Reusable pieces for modules that need a Draygo login (all use the one login popup):
//   <RequireAuth>…</RequireAuth>  children only when signed in; otherwise the sign-in popup, which
//                                 cannot be closed (no sample data behind it)
//   <SignInPanel reason="…" />     the login form inline (for pages that want it in the layout)
//   <SessionBar />                 "signed in as … · Sign out"
import { useEffect, type ReactNode } from "react";
import { displayName, useAuth } from "./AuthProvider";
import { LoginForm } from "./LoginForm";

const C = { surface: "#1a202c", border: "#2d3748", muted: "#94a3b8", primary: "#fc0b05" };

/**
 * Pages that need a Draygo login: children only for signed-in visitors. Everyone else gets the
 * sign-in popup (it cannot be closed) over an empty page: no sample data, no way past it.
 */
export function RequireAuth({ children, reason = "Sign in with your Draygo account to use this." }: { children: ReactNode; reason?: string }) {
  const { ready, signedIn, openLogin } = useAuth();
  // Also reopens it if the session ends (sign-out in another tab, expired refresh token).
  useEffect(() => {
    if (ready && !signedIn) openLogin(reason);
  }, [ready, signedIn, openLogin, reason]);

  if (signedIn) return <>{children}</>;
  return (
    <div className="grid min-h-[calc(100vh-80px)] place-items-center px-4" style={{ background: "#0f172a", color: C.muted }}>
      <p className="text-sm">{ready ? "Sign in to continue." : "Loading…"}</p>
    </div>
  );
}

export function SignInPanel({ title = "Sign in for live data", reason, idPrefix = "panel" }: { title?: string; reason: string; idPrefix?: string }) {
  return (
    <section aria-labelledby={`${idPrefix}-title`} className="rounded-xl border p-4" style={{ background: C.surface, borderColor: C.border }}>
      <h2 id={`${idPrefix}-title`} className="text-sm font-semibold">{title}</h2>
      <p className="mt-1 mb-3 text-sm" style={{ color: C.muted }}>{reason}</p>
      <LoginForm idPrefix={idPrefix} />
    </section>
  );
}

export function SessionBar() {
  const { user, signOut } = useAuth();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm" style={{ background: "rgba(34,197,94,0.08)", borderColor: "rgba(34,197,94,0.3)" }}>
      <span><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-[#22c55e]" aria-hidden /> Live data · signed in as <strong>{displayName(user)}</strong></span>
      <button type="button" onClick={() => void signOut()} className="text-xs hover:underline" style={{ color: C.muted }}>Sign out</button>
    </div>
  );
}
