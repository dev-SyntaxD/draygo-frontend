'use client';

import { CreditCard } from 'lucide-react';
import { isApiError } from '@/dashboard/lib/api/client';

/** True when the API answered 503 because payments (Stripe) are not configured yet. */
export function isPaymentsUnavailableError(error: unknown): boolean {
  return isApiError(error) && error.statusCode === 503;
}

/**
 * Explains why a paid checkout did not start. Paid plans and credit packs return 503 until
 * the payment provider is configured (payments workstream).
 */
export function PaymentsUnavailableNotice({ className }: { className?: string }) {
  return (
    <div
      role="status"
      className={`flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm ${className ?? ''}`}
    >
      <CreditCard
        className="mt-0.5 h-5 w-5 shrink-0 text-[var(--muted-foreground)]"
        aria-hidden
      />
      <div>
        <p className="font-semibold text-[var(--foreground)]">
          Online payments are not available yet
        </p>
        <p className="mt-1 text-[var(--muted-foreground)]">
          Paid plans and credit packs can be purchased once payments are set up. Nothing
          was charged. Free plans can still be activated.
        </p>
      </div>
    </div>
  );
}
