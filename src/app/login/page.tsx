"use client";
// Website login page (common Draygo account login). /login?next=/track/vessel returns there after
// signing in. Other modules link here or wrap their content in <RequireAuth>.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PageShell } from "@/components/marketing/Sections";
import { LoginForm, displayName, useAuth } from "@/components/auth";
import { DASHBOARD_BASE_URL } from "@/lib/site";

/** Only paths on this website (no "//host" or absolute URLs: no open redirect). */
function safeNext(raw: string | null): string {
  return raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
}

export default function LoginPage() {
  const router = useRouter();
  const { ready, signedIn, user, signOut } = useAuth();
  const [next, setNext] = useState("/");
  useEffect(() => setNext(safeNext(new URLSearchParams(window.location.search).get("next"))), []);

  return (
    <PageShell>
      <div className="grid min-h-[calc(100vh-80px)] place-items-center px-4 py-12" style={{ background: "#0f172a", color: "#f1f5f9" }}>
        <div className="w-full max-w-md rounded-2xl border p-6 md:p-8" style={{ background: "#1a202c", borderColor: "#2d3748" }}>
          <h1 className="text-2xl font-bold">Sign in</h1>
          {!ready ? (
            <p className="mt-4 text-sm text-[#94a3b8]">Loading…</p>
          ) : signedIn ? (
            <div className="mt-4 space-y-4">
              <p className="text-sm text-[#94a3b8]">You are signed in as <strong className="text-white">{displayName(user)}</strong>.</p>
              <div className="flex flex-wrap gap-2">
                <Link href={next} className="rounded-md px-5 py-2.5 text-sm font-semibold text-white" style={{ background: "#fc0b05" }}>Continue</Link>
                <button type="button" onClick={() => void signOut()} className="rounded-md border px-5 py-2.5 text-sm font-semibold" style={{ borderColor: "#2d3748" }}>Sign out</button>
              </div>
            </div>
          ) : (
            <>
              <p className="mt-1 mb-5 text-sm text-[#94a3b8]">Use your Draygo account to see live tracking and quotes on this website.</p>
              <LoginForm idPrefix="page" onSuccess={() => router.replace(next)} />
            </>
          )}
          <p className="mt-6 border-t pt-4 text-xs text-[#94a3b8]" style={{ borderColor: "#2d3748" }}>
            Looking for the full Draygo app? <a href={`${DASHBOARD_BASE_URL}/login`} className="underline hover:text-white">Open the dashboard</a>
          </p>
        </div>
      </div>
    </PageShell>
  );
}
