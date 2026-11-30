"use client";
// Container tracking: the Draygo dashboard's container tracking screen (copied under src/dashboard),
// real data only. A Draygo login is required; signed-out visitors get the sign-in popup and
// nothing else.
import dynamic from "next/dynamic";
import { PageShell } from "@/components/marketing/Sections";
import { RequireAuth } from "@/components/auth";

const ContainerTrackingApp = dynamic(() => import("@/dashboard/container-tracking-app"), {
  ssr: false,
  loading: () => <div className="grid min-h-[60vh] place-items-center text-sm text-white/60">Loading container tracking…</div>,
});

export default function TrackContainerPage() {
  return (
    <PageShell>
      <RequireAuth reason="Sign in with your Draygo account to track your containers live: ocean status, vessel and position.">
        <ContainerTrackingApp />
      </RequireAuth>
    </PageShell>
  );
}
