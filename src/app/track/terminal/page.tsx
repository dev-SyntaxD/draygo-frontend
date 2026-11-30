"use client";
// Terminal tracking: the terminals from the Draygo API (list on the left, map on the right) and,
// for one terminal, the dashboard's tracking screen with the yard (copied under src/dashboard).
// Real data only. A Draygo login is required; signed-out visitors get the sign-in popup and
// nothing else.
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { PageShell } from "@/components/marketing/Sections";
import { D, DashFrame, readQuery, setQuery } from "@/components/tracking/dash";
import { RequireAuth } from "@/components/auth";
import { fetchTerminals, type PublicTerminal } from "@/lib/terminals-api";

const TerminalListApp = dynamic(() => import("@/dashboard/terminal-list-app"), {
  ssr: false,
  loading: () => <div className="grid min-h-[60vh] place-items-center text-sm text-white/60">Loading terminals…</div>,
});

const TerminalTrackingApp = dynamic(() => import("@/dashboard/terminal-tracking-app"), {
  ssr: false,
  loading: () => <div className="grid min-h-[60vh] place-items-center text-sm text-white/60">Loading terminal tracking…</div>,
});

// ------------------------------------------------------------------ one terminal

/** `q` is a terminal code (or a name typed on the home page): find it, then open its tracking screen. */
function OneTerminal({ q }: { q: string }) {
  // undefined: looking it up; null: not found.
  const [id, setId] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let off = false;
    setId(undefined);
    const lq = q.trim().toLowerCase();
    fetchTerminals(q, undefined, 10)
      .then((list) => {
        const hit = list.find((t) => t.code.toLowerCase() === lq) ?? list.find((t) => t.name.toLowerCase() === lq) ?? list[0];
        if (!off) setId(hit?.id ?? null);
      })
      .catch(() => { if (!off) setId(null); });
    return () => { off = true; };
  }, [q]);

  if (id) return <TerminalTrackingApp terminalId={id} />;
  return (
    <DashFrame>
      {id === undefined ? (
        <p className="p-6 text-sm" style={{ color: D.mutedText }}>Loading…</p>
      ) : (
        <div className="space-y-2 p-6 text-sm">
          <p>We couldn&apos;t find a terminal for &ldquo;{q}&rdquo;.</p>
          {/* A full page load: this page reads ?q= on load. */}
          <a href="/track/terminal/" className="underline" style={{ color: D.mutedText }}>← Back to all terminals</a>
        </div>
      )}
    </DashFrame>
  );
}

function TerminalPage() {
  // undefined: not read yet; null: show the list.
  const [q, setQ] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    const read = () => setQ(readQuery() || null);
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  if (q === undefined) return <DashFrame><p className="p-6 text-sm" style={{ color: D.mutedText }}>Loading…</p></DashFrame>;
  if (q) return <OneTerminal q={q} />;
  return (
    <TerminalListApp onOpen={(t) => { setQuery(t.code); setQ(t.code); window.scrollTo({ top: 0 }); }} />
  );
}

export default function TrackTerminalPage() {
  return (
    <PageShell>
      <RequireAuth reason="Sign in with your Draygo account to track terminals live: the 3D yard, your containers and the vessels at berth.">
        <TerminalPage />
      </RequireAuth>
    </PageShell>
  );
}
