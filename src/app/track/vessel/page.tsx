"use client";
// Vessel tracking: the Draygo dashboard's vessel tracking screen (copied under src/dashboard),
// real data only. A Draygo login is required; signed-out visitors get the sign-in popup and
// nothing else.
import dynamic from "next/dynamic";
import { PageShell } from "@/components/marketing/Sections";
import { RequireAuth } from "@/components/auth";

const VesselTrackingApp = dynamic(() => import("@/dashboard/vessel-tracking-app"), {
  ssr: false,
  loading: () => <div className="grid min-h-[60vh] place-items-center text-sm text-white/60">Loading vessel tracking…</div>,
});

export default function TrackVesselPage() {
  return (
    <PageShell>
      <RequireAuth reason="Sign in with your Draygo account to see live AIS positions, tracks and the containers on board your vessels.">
        <VesselTrackingApp />
      </RequireAuth>
    </PageShell>
  );
}
