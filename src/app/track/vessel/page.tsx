"use client";
// Vessel tracking: the Draygo dashboard's vessel tracking screen (copied under src/dashboard),
// real data only. No login needed: signed-out visitors go through the site API (server/site-api.mjs,
// a Draygo service account like DrayageRate's); signed-in users use their own access.
import dynamic from "next/dynamic";
import { PageShell } from "@/components/marketing/Sections";

const VesselTrackingApp = dynamic(() => import("@/dashboard/vessel-tracking-app"), {
  ssr: false,
  loading: () => <div className="grid min-h-[60vh] place-items-center text-sm text-white/60">Loading vessel tracking…</div>,
});

export default function TrackVesselPage() {
  return (
    <PageShell>
      <VesselTrackingApp />
    </PageShell>
  );
}
