'use client';

import { T, useI18n } from '@/dashboard/i18n';
import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  AlertTriangle,
  Anchor,
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  Gauge,
  Link2,
  Loader2,
  MapPin,
  PackageSearch,
  RefreshCw,
  Repeat,
  Search,
  Ship,
  Trash2,
} from 'lucide-react';
import { Button } from '@/dashboard/components/ui/button';
import { DASHBOARD_BASE_URL } from '@/lib/site';
import { ConfirmationDialog } from '@/dashboard/components/ui/confirmation-dialog';
import { ago } from '@/dashboard/features/vessel-tracking/components/vessel-timeline';
import { useVesselLiveSocket } from '@/dashboard/features/vessel-tracking/api/vessel-live.socket';
import type { TrackedVessel } from '@/dashboard/features/vessel-tracking/api/vessel-tracking.api';
import {
  useContainerWatchQuery,
  useContainerWatchesQuery,
  useRefreshContainerMutation,
  useRemoveContainerMutation,
  useTrackContainerMutation,
  type ContainerWatch,
  type ContainerWatchDetail,
  type ContainerWatchEvent,
} from '../api/container-tracking.api';
import { checkContainer } from '../container-number';
import { LinkVesselDialog } from '../components/link-vessel-dialog';

const VesselMap = dynamic(
  () => import('@/dashboard/features/vessel-tracking/components/vessel-map'),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        className="flex h-full items-center justify-center gap-2 text-sm"
      >
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Loading map...
      </div>
    ),
  },
);

const CARD =
  'rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_1px_2px_rgba(16,24,40,0.04)]';
const PRIMARY = 'bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90';
const LIVE_MS = 30 * 60_000;
const noop = () => undefined;

const SOURCE_LABEL: Record<ContainerWatch['source'], string> = {
  draygo: 'From your Draygo job',
  provider: 'Found by shipping line',
  manual: 'Linked by hand',
  none: 'Vessel unknown',
};

function liveState(w: ContainerWatch): 'live' | 'stale' | 'none' {
  if (!w.position?.at) return 'none';
  return Date.now() - new Date(w.position.at).getTime() < LIVE_MS ? 'live' : 'stale';
}

function StatusDot({ w }: { w: ContainerWatch }) {
  const { t } = useI18n();
  const s = liveState(w);
  const meta =
    s === 'live'
      ? { c: '#12a150', l: t('Live') }
      : s === 'stale'
        ? { c: '#d98a00', l: t('Last known') }
        : w.vessel
          ? { c: 'var(--muted-foreground)', l: t('No signal') }
          : { c: '#dc3545', l: t('No vessel') };
  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-semibold"
      style={{ color: meta.c }}
    >
      <span
        className="h-2 w-2 rounded-full"
        style={{ background: meta.c }}
        aria-hidden
      />
      {meta.l}
    </span>
  );
}

export function ContainerTrackingView() {
  const { t } = useI18n();
  const [input, setInput] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const list = useContainerWatchesQuery();
  const track = useTrackContainerMutation();
  const check = checkContainer(input);

  const watches = useMemo(() => list.data ?? [], [list.data]);
  const selectedId = selected ?? watches[0]?.id ?? null;
  const shown = useMemo(() => {
    const q = filter.trim().toUpperCase();
    return q
      ? watches.filter((w) =>
          [w.containerNumber, w.vesselName, w.carrierName, w.job?.jobNumber]
            .filter(Boolean)
            .some((s) => s!.toUpperCase().includes(q)),
        )
      : watches;
  }, [watches, filter]);
  const vesselIds = useMemo(
    () => [...new Set(watches.flatMap((w) => (w.vessel ? [w.vessel.id] : [])))],
    [watches],
  );
  const socketLive = useVesselLiveSocket(vesselIds);

  const submit = () => {
    if (check.state !== 'valid') return;
    track.mutate(check.number, {
      onSuccess: (d) => {
        setSelected(d.id);
        setInput('');
      },
    });
  };

  return (
    <div className="container-root flex flex-col gap-4 bg-[var(--background)] lg:h-[calc(100vh-120px)] lg:flex-row">
      {/* Left: search, tracked containers and all the details. Right: the map. */}
      <div className="space-y-4 overflow-y-auto pr-1 lg:w-[420px] lg:shrink-0">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[var(--foreground)]">
              <T>{'Container Tracking'}</T>
            </h1>
            <p className="text-sm text-[var(--muted-foreground)]">
              <T>{'Enter a container number to find its vessel and follow it live.'}</T>
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              socketLive
                ? 'bg-[rgba(18,161,80,0.12)] text-[#12a150]'
                : 'bg-[var(--muted)] text-[var(--muted-foreground)]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${socketLive ? 'bg-[#12a150]' : 'bg-[var(--muted-foreground)]'}`}
              aria-hidden
            />
            {socketLive ? t('Live AIS connected') : t('Live AIS offline')}
          </span>
        </div>

        <form
          className={`${CARD} p-4`}
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <label
            htmlFor="ct-number"
            className="mb-1.5 block text-xs font-semibold text-[var(--foreground)]"
          >
            <T>{'Container number'}</T>
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <PackageSearch
                className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]"
                aria-hidden
              />
              <input
                id="ct-number"
                value={input}
                onChange={(e) => setInput(e.target.value.toUpperCase())}
                placeholder="MSKU9070323"
                maxLength={20}
                autoComplete="off"
                aria-invalid={check.state === 'format' || check.state === 'check_digit'}
                aria-describedby="ct-number-hint"
                className="h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] pr-3 pl-9 font-mono text-sm tracking-wide text-[var(--foreground)] uppercase outline-none focus:border-[var(--primary)]"
              />
            </div>
            <Button
              type="submit"
              disabled={check.state !== 'valid' || track.isPending}
              className={`h-11 ${PRIMARY}`}
            >
              {track.isPending ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <Search className="mr-1.5 h-4 w-4" aria-hidden />
              )}
              {track.isPending ? t('Looking up...') : t('Track container')}
            </Button>
          </div>
          <p id="ct-number-hint" className="mt-1.5 min-h-4 text-xs" aria-live="polite">
            {check.state === 'valid' ? (
              <span className="inline-flex items-center gap-1 text-[#12a150]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                <T>{'Valid ISO 6346 number'}</T>
              </span>
            ) : check.state === 'check_digit' ? (
              <span className="text-[#dc3545]">
                {t('Check digit does not match: this number should end in {d}', {
                  d: check.expected,
                })}
              </span>
            ) : check.state === 'format' ? (
              <span className="text-[#dc3545]">
                <T>{'4 letters (the 4th is U, J or Z) followed by 7 digits.'}</T>
              </span>
            ) : (
              <span className="text-[var(--muted-foreground)]">
                <T>
                  {'Works for containers on your Draygo jobs and any other container.'}
                </T>
              </span>
            )}
          </p>
        </form>

      <aside className={`${CARD} flex flex-col`}>
        <div className="border-b border-[var(--border)] p-3">
          <p className="mb-2 px-1 text-sm font-bold text-[var(--foreground)]">
            {t('Tracked containers ({n})', { n: watches.length })}
          </p>
          {watches.length > 4 ? (
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={t('Filter by container, vessel, carrier...')}
              aria-label={t('Filter tracked containers')}
              className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)]"
            />
          ) : null}
        </div>
        <ul className="max-h-[260px] divide-y divide-[var(--border)] overflow-y-auto">
          {list.isLoading ? (
            <li className="flex items-center justify-center gap-2 p-6 text-sm text-[var(--muted-foreground)]">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />{' '}
              <T>{'Loading...'}</T>
            </li>
          ) : shown.length === 0 ? (
            <li className="p-6 text-center text-sm text-[var(--muted-foreground)]">
              {watches.length ? (
                <T>{'No container matches.'}</T>
              ) : (
                <T>{'No containers yet. Enter a number above to start.'}</T>
              )}
            </li>
          ) : (
            shown.map((w) => {
              const on = w.id === selectedId;
              return (
                <li key={w.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(w.id)}
                    aria-current={on}
                    className={`w-full px-4 py-3 text-left transition-colors ${
                      on
                        ? 'bg-[color-mix(in_srgb,var(--primary)_8%,transparent)]'
                        : 'hover:bg-[var(--muted)]/40'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-bold text-[var(--foreground)]">
                        {w.containerNumber}
                      </span>
                      <StatusDot w={w} />
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-[var(--muted-foreground)]">
                      {[w.carrierName, w.vesselName ?? t('Vessel unknown')]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </aside>

        {selectedId ? (
          <WatchDetail id={selectedId} onRemoved={() => setSelected(null)} />
        ) : (
          <div
            className={`${CARD} flex flex-col items-center justify-center gap-3 p-6 text-center`}
          >
            <Ship className="h-8 w-8 text-[var(--muted-foreground)]" aria-hidden />
            <p className="max-w-sm text-sm text-[var(--muted-foreground)]">
              <T>
                {
                  'Track a container to see the vessel carrying it, where it is now, and its shipment history.'
                }
              </T>
            </p>
          </div>
        )}
      </div>

      <div
        className={`${CARD} relative h-[420px] overflow-hidden lg:h-auto lg:min-w-0 lg:flex-1`}
      >
        <WatchMap id={selectedId} />
      </div>
    </div>
  );
}

function WatchDetail({ id, onRemoved }: { id: string; onRemoved: () => void }) {
  const { t } = useI18n();
  const q = useContainerWatchQuery(id);
  const refresh = useRefreshContainerMutation();
  const remove = useRemoveContainerMutation();
  const [linking, setLinking] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const w = q.data;

  if (q.isLoading || !w)
    return (
      <div
        className={`${CARD} flex min-h-[160px] items-center justify-center gap-2 text-sm text-[var(--muted-foreground)]`}
      >
        {q.isError ? (
          <T>{'Could not load this container.'}</T>
        ) : (
          <>
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden />{' '}
            <T>{'Loading...'}</T>
          </>
        )}
      </div>
    );

  const issue =
    w.liveIssue === 'no_vessel'
      ? (w.lastError ?? t('The vessel is not known yet. Link it to track it live.'))
      : w.liveIssue === 'no_mmsi'
        ? t(
            '{vessel} has no MMSI in Draygo, so its live AIS position is unavailable. Add the MMSI under Vessels.',
            {
              vessel: w.vesselName ?? '',
            },
          )
        : w.liveIssue === 'no_signal'
          ? t(
              'No AIS position received for {vessel} yet. It appears as soon as the vessel transmits.',
              {
                vessel: w.vesselName ?? '',
              },
            )
          : null;

  const stats: Array<{ icon: typeof Ship; label: string; value: string }> = [
    { icon: Ship, label: t('Vessel'), value: w.vesselName ?? '—' },
    { icon: Anchor, label: t('Voyage'), value: w.voyage ?? '—' },
    {
      icon: Gauge,
      label: t('Speed'),
      value: w.position?.speed != null ? `${w.position.speed.toFixed(1)} kn` : '—',
    },
    {
      icon: Compass,
      label: t('Course'),
      value: w.position?.course != null ? `${Math.round(w.position.course)}°` : '—',
    },
    {
      icon: Clock,
      label: t('Last update'),
      value: w.position?.at ? ago(w.position.at, t) : '—',
    },
    {
      icon: MapPin,
      label: t('ETA'),
      value: w.eta
        ? new Date(w.eta).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })
        : '—',
    },
  ];

  return (
    <div className="space-y-5">
      <div className={`${CARD} p-4 sm:p-5`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-mono text-xl font-bold text-[var(--foreground)]">
                {w.containerNumber}
              </h2>
              <StatusDot w={w} />
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[var(--muted-foreground)]">
              <span>{w.carrierName ?? t('Carrier unknown')}</span>
              <span aria-hidden>·</span>
              <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-xs font-semibold text-[var(--foreground)]">
                {t(SOURCE_LABEL[w.source])}
              </span>
              {w.job ? (
                <Link
                  href={`${DASHBOARD_BASE_URL}/dashboard/container-jobs/${w.job.id}`}
                  className="font-semibold text-[var(--primary)] hover:underline"
                >
                  {w.job.jobNumber}
                </Link>
              ) : null}
              {w.shipmentStatus ? (
                <span className="capitalize">
                  · {w.shipmentStatus.replace(/_/g, ' ')}
                </span>
              ) : null}
            </p>
            {w.origin || w.destination ? (
              <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-[var(--foreground)]">
                {w.origin ?? '—'} <ArrowRight className="h-3.5 w-3.5" aria-hidden />{' '}
                {w.destination ?? '—'}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={refresh.isPending}
              onClick={() => refresh.mutate(w.id)}
            >
              <RefreshCw
                className={`mr-1.5 h-4 w-4 ${refresh.isPending ? 'animate-spin' : ''}`}
                aria-hidden
              />
              <T>{'Refresh'}</T>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmRemove(true)}
              aria-label={t('Stop tracking')}
            >
              <Trash2 className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3">
          {stats.map((s) => (
            <div key={s.label} className="rounded-xl border border-[var(--border)] p-3">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[var(--muted-foreground)] uppercase">
                <s.icon className="h-3.5 w-3.5" aria-hidden /> {s.label}
              </dt>
              <dd
                className="mt-1 truncate text-sm font-bold text-[var(--foreground)] tabular-nums"
                title={s.value}
              >
                {s.value}
              </dd>
            </div>
          ))}
        </dl>

        {issue ? (
          <p className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-[rgba(217,138,0,0.1)] px-3 py-2 text-sm text-[#b26f00]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span className="flex-1">{issue}</span>
            {w.liveIssue === 'no_vessel' ? (
              <Button
                size="sm"
                className={`shrink-0 ${PRIMARY}`}
                onClick={() => setLinking(true)}
              >
                <Link2 className="mr-1.5 h-4 w-4" aria-hidden />
                <T>{'Link vessel'}</T>
              </Button>
            ) : null}
          </p>
        ) : null}
        <p className="mt-2 text-xs text-[var(--muted-foreground)]">
          {w.lastCheckedAt
            ? t('Checked {ago}. Refreshes automatically.', {
                ago: ago(w.lastCheckedAt, t),
              })
            : null}
          {w.vessel ? (
            <>
              {' '}
              <button
                type="button"
                onClick={() => setLinking(true)}
                className="font-semibold text-[var(--primary)] hover:underline"
              >
                <T>{'Wrong vessel? Change it'}</T>
              </button>
            </>
          ) : null}
        </p>
      </div>

      <History events={w.events} />

      {linking ? (
        <LinkVesselDialog watch={w} onClose={() => setLinking(false)} />
      ) : null}
      <ConfirmationDialog
        open={confirmRemove}
        variant="danger"
        title={t('Stop tracking')}
        description={t('Stop tracking {container}? Its history is removed too.', {
          container: w.containerNumber,
        })}
        confirmText={t('Stop tracking')}
        cancelText={t('Keep it')}
        onCancel={() => setConfirmRemove(false)}
        onConfirm={() => {
          setConfirmRemove(false);
          remove.mutate(w.id, { onSuccess: onRemoved });
        }}
      />
    </div>
  );
}

/** The right-hand map: the vessel carrying the selected container (a globe when there is none). */
function WatchMap({ id }: { id: string | null }) {
  const q = useContainerWatchQuery(id);
  const w = id ? q.data : undefined;

  const vessels: TrackedVessel[] = useMemo(() => {
    if (!w?.vessel || !w.position) return [];
    return [
      {
        id: w.vessel.id,
        name: w.vessel.name,
        imoNumber: null,
        mmsi: w.vessel.mmsi,
        tracked: true,
        trackingEnabled: true,
        live: liveState(w) === 'live',
        latitude: w.position.latitude,
        longitude: w.position.longitude,
        speed: w.position.speed,
        course: w.position.course,
        heading: w.live?.heading ?? null,
        navStatus: null,
        navStatusLabel: w.live?.navStatusLabel ?? null,
        destination: w.live?.destination ?? null,
        eta: w.live?.eta ?? null,
        lastPositionAt: w.position.at,
        openJobs: 0,
      },
    ];
  }, [w]);

  return (
    <>
      <VesselMap
        vessels={vessels}
        selectedId={w?.vessel?.id ?? null}
        track={w?.live?.track ?? []}
        onSelect={noop}
      />
      {!vessels.length ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-4">
          <span className="rounded-full bg-[var(--surface)]/95 px-3 py-1.5 text-xs font-semibold text-[var(--muted-foreground)] shadow">
            {id && q.isLoading ? (
              <T>{'Loading...'}</T>
            ) : id ? (
              <T>{'No live position to show yet'}</T>
            ) : (
              <T>{'Track a container to see it on the map'}</T>
            )}
          </span>
        </div>
      ) : null}
    </>
  );
}

const KIND_META: Record<string, { icon: typeof Ship; color: string; label: string }> = {
  vessel_change: { icon: Repeat, color: '#d98a00', label: 'Vessel change' },
  transshipment: { icon: Repeat, color: '#7c3aed', label: 'Transshipment' },
  linked: { icon: Link2, color: 'var(--primary)', label: 'Vessel linked' },
  milestone: { icon: MapPin, color: '#2563eb', label: 'Milestone' },
};

function History({ events }: { events: ContainerWatchDetail['events'] }) {
  const { t } = useI18n();
  return (
    <div className={`${CARD} flex max-h-[360px] flex-col`}>
      <p className="border-b border-[var(--border)] px-4 py-3 text-sm font-bold text-[var(--foreground)]">
        <T>{'Tracking history'}</T>
      </p>
      {events.length === 0 ? (
        <p className="p-6 text-center text-sm text-[var(--muted-foreground)]">
          <T>{'No events yet. Milestones and vessel changes show up here.'}</T>
        </p>
      ) : (
        <ol className="flex-1 space-y-0 overflow-y-auto px-4 py-3">
          {events.map((e: ContainerWatchEvent, i) => {
            const m = KIND_META[e.kind] ?? KIND_META.milestone;
            return (
              <li key={e.id} className="relative flex gap-3 pb-4">
                {i < events.length - 1 ? (
                  <span
                    className="absolute top-7 bottom-0 left-[13px] w-px bg-[var(--border)]"
                    aria-hidden
                  />
                ) : null}
                <span
                  className="relative z-[1] mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                  style={{
                    background: `color-mix(in srgb, ${m.color} 14%, transparent)`,
                    color: m.color,
                  }}
                  aria-hidden
                >
                  <m.icon className="h-3.5 w-3.5" />
                </span>
                <div className={`min-w-0 ${e.actual ? '' : 'opacity-70'}`}>
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    {e.description}
                  </p>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    {[
                      e.location,
                      e.vesselName,
                      new Date(e.at).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      }),
                      e.actual ? null : t('planned'),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {e.kind !== 'milestone' ? (
                    <span
                      className="text-[10px] font-semibold uppercase"
                      style={{ color: m.color }}
                    >
                      {t(m.label)}
                    </span>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
