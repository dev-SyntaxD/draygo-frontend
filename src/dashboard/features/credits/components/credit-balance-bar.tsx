'use client';

import { useId, useState } from 'react';
import { getErrorMessage } from '@/dashboard/lib/api/error-utils';
import {
  PaymentsUnavailableNotice,
  isPaymentsUnavailableError,
} from '@/dashboard/features/subscription/components/payments-unavailable-notice';
import {
  useCreditBalanceQuery,
  useCreditPacksQuery,
  usePurchaseCreditsMutation,
} from '../api/credits.queries';

export function formatPackPrice(priceCents: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(
      priceCents / 100,
    );
  } catch {
    return `${(priceCents / 100).toFixed(2)} ${currency}`;
  }
}

/**
 * Credit balance plus "buy a pack". Credits are bought as packs (`{ packId }`) priced by the
 * server; the API answers 503 until payments are configured.
 */
export function CreditBalanceBar() {
  const selectId = useId();
  const { data, isLoading, isError: balanceFailed } = useCreditBalanceQuery();
  const { data: packs = [], isLoading: packsLoading } = useCreditPacksQuery();
  const purchase = usePurchaseCreditsMutation();
  const [packId, setPackId] = useState('');
  const balance = data?.balanceCredits ?? 0;
  const selectedPackId = packId || packs[0]?.id || '';

  const buyPack = () => {
    if (!selectedPackId) return;
    purchase.mutate(selectedPackId);
  };

  return (
    <div className="mb-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p
            className="text-sm font-semibold text-[var(--foreground)]"
            aria-live="polite"
          >
            {isLoading
              ? 'Loading credits...'
              : balanceFailed
                ? 'Credit balance unavailable'
                : `${balance} credits`}
          </p>
          <p className="text-xs text-[var(--muted-foreground)]">
            A detailed quote uses 1 credit. A branded PDF uses 1 credit.
          </p>
        </div>
        {packs.length > 0 ? (
          <div className="flex items-center gap-2">
            <label htmlFor={selectId} className="sr-only">
              Credit pack
            </label>
            <select
              id={selectId}
              value={selectedPackId}
              onChange={(event) => setPackId(event.target.value)}
              className="rounded border border-[var(--border)] bg-transparent px-2 py-1 text-sm"
            >
              {packs.map((pack) => (
                <option key={pack.id} value={pack.id}>
                  {pack.name}: {pack.totalCredits} credits,{' '}
                  {formatPackPrice(pack.priceCents, pack.currency)}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={buyPack}
              disabled={purchase.isPending || !selectedPackId}
              className="rounded bg-[var(--color-primary)] px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {purchase.isPending ? 'Starting checkout...' : 'Buy credits'}
            </button>
          </div>
        ) : packsLoading ? null : (
          <p className="text-xs text-[var(--muted-foreground)]">
            No credit packs are on sale right now.
          </p>
        )}
      </div>
      {purchase.isError ? (
        isPaymentsUnavailableError(purchase.error) ? (
          <PaymentsUnavailableNotice className="mt-3" />
        ) : (
          <p className="mt-2 text-sm text-[var(--danger)]" role="alert">
            {getErrorMessage(purchase.error)}
          </p>
        )
      ) : null}
      {purchase.isSuccess && !purchase.data.checkout?.checkoutUrl ? (
        <p className="mt-2 text-sm text-[var(--success)]" role="status">
          Purchase recorded ({String(purchase.data.purchase.status).toLowerCase()}).
          Your balance updates once payment completes.
        </p>
      ) : null}
    </div>
  );
}
