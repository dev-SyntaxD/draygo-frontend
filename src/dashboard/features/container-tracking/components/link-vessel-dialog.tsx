'use client';

import { T, useI18n } from '@/dashboard/i18n';
import { useEffect, useState } from 'react';
import { Loader2, Search, Ship, X } from 'lucide-react';
import { Button } from '@/dashboard/components/ui/button';
import {
  useLinkVesselMutation,
  useVesselOptionsQuery,
  type ContainerWatchDetail,
} from '../api/container-tracking.api';

/** Pick the vessel carrying the container by name, IMO or MMSI (or go back to automatic). */
export function LinkVesselDialog({
  watch,
  onClose,
}: {
  watch: ContainerWatchDetail;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  useEffect(() => {
    const id = setTimeout(() => setDebounced(q), 300);
    return () => clearTimeout(id);
  }, [q]);
  const options = useVesselOptionsQuery(debounced);
  const link = useLinkVesselMutation();

  const choose = (vesselId: string | null) =>
    link.mutate({ id: watch.id, vesselId }, { onSuccess: onClose });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="link-vessel-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-6 py-4">
          <div>
            <h2
              id="link-vessel-title"
              className="text-lg font-bold text-[var(--foreground)]"
            >
              <T>{'Link the vessel'}</T>
            </h2>
            <p className="text-sm text-[var(--muted-foreground)]">
              {t('Which vessel carries {container}? Search by name, IMO or MMSI.', {
                container: watch.containerNumber,
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Close')}
            className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--muted)]"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <div className="space-y-3 px-6 py-4">
          <label className="relative block">
            <span className="sr-only">
              <T>{'Search vessels'}</T>
            </span>
            <Search
              className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]"
              aria-hidden
            />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('e.g. MSC TERESA, 9839131 or 636019825')}
              className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] pr-3 pl-9 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)]"
              maxLength={60}
            />
          </label>
          {watch.manualVessel ? (
            <Button
              variant="secondary"
              className="w-full"
              disabled={link.isPending}
              onClick={() => choose(null)}
            >
              <T>{'Find the vessel automatically again'}</T>
            </Button>
          ) : null}
        </div>
        <ul className="min-h-0 flex-1 divide-y divide-[var(--border)] overflow-y-auto border-t border-[var(--border)]">
          {debounced.trim().length < 2 ? (
            <li className="px-6 py-6 text-center text-sm text-[var(--muted-foreground)]">
              <T>{'Type at least 2 characters.'}</T>
            </li>
          ) : options.isLoading ? (
            <li className="flex items-center justify-center gap-2 px-6 py-6 text-sm text-[var(--muted-foreground)]">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />{' '}
              <T>{'Searching...'}</T>
            </li>
          ) : (options.data ?? []).length === 0 ? (
            <li className="px-6 py-6 text-center text-sm text-[var(--muted-foreground)]">
              <T>{'No vessel found. Add it under Vessels (with its MMSI) first.'}</T>
            </li>
          ) : (
            (options.data ?? []).map((v) => (
              <li key={v.id}>
                <button
                  type="button"
                  disabled={link.isPending}
                  onClick={() => choose(v.id)}
                  className="flex w-full items-center gap-3 px-6 py-3 text-left hover:bg-[var(--muted)]/50 disabled:opacity-60"
                >
                  <Ship
                    className="h-4 w-4 shrink-0 text-[var(--primary)]"
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-[var(--foreground)]">
                      {v.name}
                    </span>
                    <span className="block text-xs text-[var(--muted-foreground)] tabular-nums">
                      IMO {v.imo ?? '—'} · MMSI {v.mmsi ?? '—'}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      v.trackable
                        ? 'bg-[rgba(18,161,80,0.12)] text-[#12a150]'
                        : 'bg-[var(--muted)] text-[var(--muted-foreground)]'
                    }`}
                  >
                    {v.trackable ? t('Live AIS') : t('No MMSI')}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
