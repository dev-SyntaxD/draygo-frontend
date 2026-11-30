'use client';

import { T, useI18n } from '@/dashboard/i18n';
import { useCallback, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  ExternalLink,
  Loader2,
  Navigation,
  RefreshCw,
  Search,
  Ship,
} from 'lucide-react';
import { Input } from '@/dashboard/components/ui';
import { Button } from '@/dashboard/components/ui/button';
import {
  useTrackedVesselsQuery,
  useVesselDetailQuery,
  useVesselStreamStatusQuery,
  type TrackedVessel,
} from '../api/vessel-tracking.api';
import { ago } from '../components/vessel-timeline';
import { useVesselLiveSocket } from '../api/vessel-live.socket';
import {
  NoPositionNotice,
  VesselTrackingSections,
  navStatusColor,
} from './vessel-detail-tracking-view';

export { VesselTimeline, ago, stamp } from '../components/vessel-timeline';

const VesselMap = dynamic(() => import('../components/vessel-map'), {
  ssr: false,
  loading: () => (
    <div role="status" className="flex h-full items-center justify-center gap-2">
      <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> <T>{'Loading map...'}</T>
    </div>
  ),
});

function VesselRow({
  vessel,
  selected,
  onSelect,
}: {
  vessel: TrackedVessel;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const { t } = useI18n();
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(vessel.id)}
        aria-current={selected}
        className={`w-full rounded-lg px-3 py-2 text-left transition-colors ${
          selected
            ? 'bg-[var(--muted)] ring-1 ring-[var(--primary)]'
            : 'hover:bg-[var(--muted)]/60'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-[var(--foreground)]">
            <Ship className="h-4 w-4 shrink-0" aria-hidden />
            <span className="truncate">{vessel.name}</span>
          </p>
          <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-semibold text-[var(--muted-foreground)]">
            <span
              aria-hidden
              className={`h-2 w-2 rounded-full ${
                vessel.live
                  ? 'animate-pulse bg-emerald-500'
                  : vessel.tracked
                    ? 'bg-amber-500'
                    : 'bg-slate-400'
              }`}
            />
            {vessel.live ? t('Live') : vessel.tracked ? t('Waiting') : t('Not tracked')}
          </span>
        </div>
        <p className="mt-0.5 truncate text-xs text-[var(--muted-foreground)]">
          {[
            vessel.navStatusLabel ? t(vessel.navStatusLabel) : null,
            vessel.speed !== null ? `${vessel.speed.toFixed(1)} kn` : null,
            vessel.destination ? `→ ${vessel.destination}` : null,
            vessel.openJobs
              ? t(vessel.openJobs === 1 ? '{n} open job' : '{n} open jobs', {
                  n: vessel.openJobs,
                })
              : null,
          ]
            .filter(Boolean)
            .join(' · ') || ago(vessel.lastPositionAt, t)}
        </p>
      </button>
    </li>
  );
}

/**
 * Vessel live tracking, laid out like the container job tracking page: the left column holds the
 * header, the vessel picker and the selected vessel's timeline and panels; the full-height map on
 * the right shows every vessel with the selected one's route. Same view for super admin, carrier
 * and dispatcher; the API scopes the vessels.
 */
export function VesselTrackingView({
  jobBasePath = '/dashboard/container-jobs',
  vesselBasePath = '/dashboard/vessels',
}: {
  jobBasePath?: string;
  /** Where a vessel's own tracking page lives (an absolute dashboard URL on the website). */
  vesselBasePath?: string;
}) {
  const { t } = useI18n();
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const list = useTrackedVesselsQuery(search);
  const status = useVesselStreamStatusQuery();
  const vessels = useMemo(() => list.data ?? [], [list.data]);
  const selectedId =
    picked && vessels.some((v) => v.id === picked) ? picked : (vessels[0]?.id ?? null);
  const detail = useVesselDetailQuery(selectedId);
  const vessel = detail.data && detail.data.id === selectedId ? detail.data : null;
  const onSelect = useCallback((id: string) => setPicked(id), []);
  const vesselIds = useMemo(() => vessels.map((v) => v.id), [vessels]);
  // Positions are pushed over Socket.IO as AIS reports arrive (polling stays as a fallback).
  const socketLive = useVesselLiveSocket(vesselIds);
  const feed = status.data;
  const feedLive = !!feed?.configured && (feed.connected || !!feed.lastMessageAt);

  const refresh = () => {
    void list.refetch();
    void status.refetch();
    if (selectedId) void detail.refetch();
  };

  return (
    <div className="vessel-root flex flex-col gap-4 bg-[var(--background)] lg:h-[calc(100vh-120px)] lg:flex-row">
      <div className="space-y-4 overflow-y-auto pr-1 lg:w-[420px] lg:shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-2xl font-bold text-[var(--foreground)]">
              <Navigation className="h-5 w-5 shrink-0" aria-hidden />
              <T>{'Vessel Tracking'}</T>
            </h1>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-[var(--muted-foreground)]">
              {feed ? (
                <span
                  className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-white uppercase"
                  style={{
                    backgroundColor: !feed.configured
                      ? '#64748b'
                      : feedLive
                        ? '#16a34a'
                        : '#f97316',
                  }}
                  title={feed.lastError ?? undefined}
                >
                  {!feed.configured
                    ? t('Live feed not set up')
                    : feedLive
                      ? t('Live AIS feed')
                      : t('Connecting to AIS…')}
                </span>
              ) : null}
              {socketLive ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                  <span
                    aria-hidden
                    className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500"
                  />
                  {t('Real-time')}
                </span>
              ) : null}
              <span>
                {t(vessels.length === 1 ? '{n} vessel' : '{n} vessels', {
                  n: vessels.length,
                })}
              </span>
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={refresh}>
            <RefreshCw className="mr-1 h-4 w-4" aria-hidden /> <T>{'Refresh'}</T>
          </Button>
        </div>

        <section
          aria-labelledby="vessel-list-heading"
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
        >
          <h2 id="vessel-list-heading" className="mb-2 text-sm font-semibold">
            <T>{'Vessels'}</T>
          </h2>
          <div className="relative mb-2">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]"
              aria-hidden
            />
            <Input
              aria-label={t('Search vessels')}
              placeholder={t('Search name, IMO or MMSI')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          {list.isLoading ? (
            <p role="status" className="text-sm text-[var(--muted-foreground)]">
              {t('Loading…')}
            </p>
          ) : list.isError ? (
            <p role="alert" className="text-sm text-[var(--danger)]">
              <T>{'Could not load vessels.'}</T>
            </p>
          ) : vessels.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">
              <T>
                {
                  'No vessels yet. Pick the vessel on a container job (and give the vessel its MMSI) to track it here.'
                }
              </T>
            </p>
          ) : (
            <ul className="max-h-64 space-y-1 overflow-y-auto">
              {vessels.map((v) => (
                <VesselRow
                  key={v.id}
                  vessel={v}
                  selected={v.id === selectedId}
                  onSelect={onSelect}
                />
              ))}
            </ul>
          )}
        </section>

        {vessel ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <p className="flex min-w-0 items-center gap-2 text-sm">
                <span
                  className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-white uppercase"
                  style={{ backgroundColor: navStatusColor(vessel.navStatus) }}
                >
                  {vessel.navStatusLabel
                    ? t(vessel.navStatusLabel)
                    : t('No status yet')}
                </span>
                <span className="truncate font-semibold text-[var(--foreground)]">
                  {vessel.name}
                </span>
              </p>
              <Link
                href={`${vesselBasePath}/${vessel.id}/tracking`}
                className="inline-flex shrink-0 items-center gap-1 text-sm text-[var(--muted-foreground)] hover:underline"
              >
                <T>{'Open'}</T> <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
            <VesselTrackingSections vessel={vessel} jobBasePath={jobBasePath} />
          </>
        ) : selectedId && detail.isLoading ? (
          <p role="status" className="text-sm text-[var(--muted-foreground)]">
            {t('Loading…')}
          </p>
        ) : null}
      </div>

      <div className="relative min-h-[400px] flex-1 overflow-hidden rounded-xl border border-[var(--border)]">
        <VesselMap
          vessels={vessels}
          selectedId={selectedId}
          track={vessel?.track ?? []}
          onSelect={onSelect}
        />
        <NoPositionNotice vessel={vessel} />
      </div>
    </div>
  );
}
