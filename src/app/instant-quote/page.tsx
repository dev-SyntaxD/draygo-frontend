"use client";
// Instant quote: the Draygo dashboard's quote calculator (copied under src/dashboard), real data
// only. No login needed: signed-out visitors go through the site API (server/site-api.mjs, a
// Draygo service account like DrayageRate's) and verify a phone before quoting.
import dynamic from "next/dynamic";
import { PageShell } from "@/components/marketing/Sections";

const QuoteCalculatorApp = dynamic(() => import("@/dashboard/quote-calculator-app"), {
  ssr: false,
  loading: () => <div className="grid min-h-[60vh] place-items-center text-sm text-white/60">Loading quote calculator…</div>,
});

export default function InstantQuotePage() {
  return (
    <PageShell>
      <QuoteCalculatorApp />
    </PageShell>
  );
}
