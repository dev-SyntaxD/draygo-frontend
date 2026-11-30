"use client";
// Instant quote: the Draygo dashboard's quote calculator (copied under src/dashboard), real data
// only. A Draygo login is required; signed-out visitors get the sign-in popup and nothing else.
import dynamic from "next/dynamic";
import { PageShell } from "@/components/marketing/Sections";
import { RequireAuth } from "@/components/auth";

const QuoteCalculatorApp = dynamic(() => import("@/dashboard/quote-calculator-app"), {
  ssr: false,
  loading: () => <div className="grid min-h-[60vh] place-items-center text-sm text-white/60">Loading quote calculator…</div>,
});

export default function InstantQuotePage() {
  return (
    <PageShell>
      <RequireAuth reason="Sign in with your Draygo account to get a live quote with real terminals, routed miles, tolls and your rates.">
        <QuoteCalculatorApp />
      </RequireAuth>
    </PageShell>
  );
}
