'use client';

import { T, useI18n } from '@/dashboard/i18n';
import { useCallback, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { Loader2, Navigation, RefreshCw } from 'lucide-react';
import { SearchableSelect } from '@/dashboard/components/ui/searchable-select';
import { Button } from '@/dashboard/components/ui/button';
import {
  useTrackedVesselsQuery,
  useVesselDetailQuery,
  useVesselStreamStatusQuery,
} from '../api/vessel-tracking.api';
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

/**
 * Vessel live tracking, laid out like the container job tracking page: the left column holds the
 * header, the vessel picker and the selected vessel's timeline and panels; the full-height map on
 * the right shows every vessel with the selected one's route. Same view for super admin, carrier
 * and dispatcher; the API scopes the vessels.
 */
export function VesselTrackingView({
  jobBasePath = '/dashboard/container-jobs',
}: {
  jobBasePath?: string;
}) {
  const { t } = useI18n();
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const list = useTrackedVesselsQuery(search);
  const status = useVesselStreamStatusQuery();
  const vessels = useMemo(() => list.data ?? [], [list.data]);
  // Website: nothing is pre-selected; the details show once a vessel is picked in the dropdown.
  const selectedId = picked;
  const detail = useVesselDetailQuery(selectedId);
  const vessel = detail.data && detail.data.id === selectedId ? detail.data : null;
  const onSelect = useCallback((id: string) => setPicked(id || null), []);
  // Dropdown options: the vessels matching the search, plus the picked one so it stays labelled.
  const options = useMemo(() => {
    const label = (v: {
      name: string;
      imoNumber?: string | null;
      mmsi?: string | null;
    }) =>
      [v.name, v.imoNumber ? `IMO ${v.imoNumber}` : v.mmsi ? `MMSI ${v.mmsi}` : null]
        .filter(Boolean)
        .join(' · ');
    const opts = vessels.map((v) => ({ value: v.id, label: label(v) }));
    if (vessel && !opts.some((o) => o.value === vessel.id)) {
      opts.unshift({ value: vessel.id, label: label(vessel) });
    }
    return opts;
  }, [vessels, vessel]);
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
            <T>{'Vessel'}</T>
          </h2>
          {list.isError ? (
            <p role="alert" className="text-sm text-[var(--danger)]">
              <T>{'Could not load vessels.'}</T>
            </p>
          ) : (
            <SearchableSelect
              id="vessel-picker"
              options={options}
              value={selectedId ?? ''}
              onChange={onSelect}
              onSearchChange={setSearch}
              placeholder={t('Select a vessel')}
              searchPlaceholder={t('Search name, IMO or MMSI')}
              isLoading={list.isLoading}
            />
          )}
          {!selectedId && !list.isLoading ? (
            <p className="mt-2 text-xs text-[var(--muted-foreground)]">
              <T>{'Pick a vessel to see its position, voyage and timeline.'}</T>
            </p>
          ) : null}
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
