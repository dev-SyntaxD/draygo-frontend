"use client";
// Container tracking: the Draygo dashboard's container tracking screen (copied under src/dashboard),
// real data only. No login needed: signed-out visitors go through the site API (server/site-api.mjs,
// a Draygo service account like DrayageRate's); signed-in users use their own access.
import dynamic from "next/dynamic";
import { PageShell } from "@/components/marketing/Sections";

const ContainerTrackingApp = dynamic(() => import("@/dashboard/container-tracking-app"), {
  ssr: false,
  loading: () => <div className="grid min-h-[60vh] place-items-center text-sm text-white/60">Loading container tracking…</div>,
});

export default function TrackContainerPage() {
  return (
    <PageShell>
      <ContainerTrackingApp />
    </PageShell>
  );
}
