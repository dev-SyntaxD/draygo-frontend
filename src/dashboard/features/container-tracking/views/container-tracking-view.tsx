'use client';

import { T, useI18n } from '@/dashboard/i18n';
import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  AlertTriangle,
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
} from 'lucide-react';
import { Button } from '@/dashboard/components/ui/button';
import { DASHBOARD_BASE_URL } from '@/lib/site';
import { ago } from '@/dashboard/features/vessel-tracking/components/vessel-timeline';
import { useVesselLiveSocket } from '@/dashboard/features/vessel-tracking/api/vessel-live.socket';
import type { TrackedVessel } from '@/dashboard/features/vessel-tracking/api/vessel-tracking.api';
import {
  useContainerWatchQuery,
  useRefreshContainerMutation,
  useTrackContainerMutation,
  type ContainerWatch,
  type ContainerWatchDetail,
  type ContainerWatchEvent,
} from '../api/container-tracking.api';
import { checkContainer } from '../container-number';
import { isSignedIn } from '@/lib/draygo-auth';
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
          : { c: 'var(--muted-foreground)', l: t('Add vessel') };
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

/** Reads ?q= (a container number from the home page form) once. */
function initialNumber(): string {
  if (typeof window === 'undefined') return '';
  return (new URLSearchParams(window.location.search).get('q') ?? '')
    .trim()
    .toUpperCase();
}

/**
 * Website layout (like the job tracking screen): search a container number, then the left column
 * shows that container (header, timeline, container details, vessel details, live status) and the
 * right column the vessel on the map. No list of followed containers.
 */
export function ContainerTrackingView() {
  const { t } = useI18n();
  const [input, setInput] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const track = useTrackContainerMutation();
  const check = checkContainer(input);
  const detail = useContainerWatchQuery(selected);
  const vesselIds = useMemo(
    () => (detail.data?.vessel ? [detail.data.vessel.id] : []),
    [detail.data?.vessel],
  );
  const socketLive = useVesselLiveSocket(vesselIds);

  const search = (number: string) => {
    track.mutate(number, {
      onSuccess: (d) => {
        setSelected(d.id);
        setInput(d.containerNumber ?? number);
        const url = new URL(window.location.href);
        url.searchParams.set('q', d.containerNumber ?? number);
        window.history.replaceState(null, '', url);
      },
    });
  };

  // A number passed from the home page: fill it in and search it straight away.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const n = initialNumber();
    if (!n) return;
    setInput(n);
    if (checkContainer(n).state === 'valid') search(n);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = () => {
    if (check.state !== 'valid') return;
    search(check.number);
  };

  return (
    <div className="container-root flex flex-col gap-4 bg-[var(--background)] lg:h-[calc(100vh-120px)] lg:flex-row">
      {/* Left: search and the container's details. Right: the map. */}
      <div className="space-y-4 overflow-y-auto pr-1 lg:w-[420px] lg:shrink-0">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[var(--foreground)]">
              <T>{'Container Tracking'}</T>
            </h1>
            <p className="text-sm text-[var(--muted-foreground)]">
              <T>{'Enter a container number to see its vessel, route and timeline.'}</T>
            </p>
          </div>
          {selected ? (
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
          ) : null}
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
              {track.isPending ? t('Looking up...') : t('Search')}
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

        {selected ? (
          <WatchDetail id={selected} />
        ) : (
          <div
            className={`${CARD} flex flex-col items-center justify-center gap-3 p-6 text-center`}
          >
            <Ship className="h-8 w-8 text-[var(--muted-foreground)]" aria-hidden />
            <p className="max-w-sm text-sm text-[var(--muted-foreground)]">
              <T>
                {
                  'Search a container to see the vessel carrying it, where it is now, and its shipment timeline.'
                }
              </T>
            </p>
          </div>
        )}
      </div>

      <div
        className={`${CARD} relative h-[420px] overflow-hidden lg:h-auto lg:min-w-0 lg:flex-1`}
      >
        <WatchMap id={selected} />
      </div>
    </div>
  );
}

/** A titled panel, like the job tracking screen's. */
function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const id = `ct-${title.toLowerCase().replace(/\W+/g, '-')}`;
  return (
    <section aria-labelledby={id} className={`${CARD} p-4`}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id={id} className="text-sm font-semibold text-[var(--foreground)]">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Detail({
  label,
  value,
  wide = false,
}: {
  label: string;
  value?: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={`min-w-0 ${wide ? 'col-span-2' : ''}`}>
      <dt className="text-[11px] font-medium text-[var(--muted-foreground)]">
        {label}
      </dt>
      <dd className="truncate text-sm text-[var(--foreground)]">{value || '—'}</dd>
    </div>
  );
}

const shortDate = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

function WatchDetail({ id }: { id: string }) {
  const { t } = useI18n();
  const q = useContainerWatchQuery(id);
  const refresh = useRefreshContainerMutation();
  const [linking, setLinking] = useState(false);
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
    w.liveIssue === 'no_mmsi'
      ? t('{vessel} has no MMSI in Draygo, so its live AIS position is unavailable.', {
          vessel: w.vesselName ?? '',
        })
      : w.liveIssue === 'no_signal'
        ? t(
            'No AIS position received for {vessel} yet. It appears as soon as the vessel transmits.',
            { vessel: w.vesselName ?? '' },
          )
        : null;
  const state = liveState(w);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 font-mono text-2xl font-bold text-[var(--foreground)]">
            <PackageSearch className="h-5 w-5 shrink-0" aria-hidden />{' '}
            {w.containerNumber}
          </h2>
          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-[var(--muted-foreground)]">
            {w.shipmentStatus ? (
              <span className="rounded-full bg-[var(--primary)] px-2 py-0.5 text-[11px] font-semibold text-white uppercase">
                {w.shipmentStatus.replace(/_/g, ' ')}
              </span>
            ) : null}
            <StatusDot w={w} />
            <span>{w.carrierName ?? w.ownerCode}</span>
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={refresh.isPending}
            onClick={() => refresh.mutate(w.id)}
          >
            <RefreshCw
              className={`mr-1 h-4 w-4 ${refresh.isPending ? 'animate-spin' : ''}`}
              aria-hidden
            />
            <T>{'Refresh'}</T>
          </Button>
        </div>
      </div>

      {/* Timeline: shipment milestones, vessel changes and transshipments */}
      <History events={w.events} />

      <Panel title={t('Container details')}>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Detail label={t('Container #')} value={w.containerNumber} />
          <Detail label={t('Shipping line')} value={w.carrierName ?? w.ownerCode} />
          <Detail label={t('Origin')} value={w.origin} />
          <Detail label={t('Destination')} value={w.destination} />
          <Detail label={t('ETA')} value={shortDate(w.eta)} />
          <Detail
            label={t('Status')}
            value={w.shipmentStatus ? w.shipmentStatus.replace(/_/g, ' ') : ''}
          />
          <Detail label={t('Found by')} value={t(SOURCE_LABEL[w.source])} />
          <Detail
            label={t('Draygo job')}
            value={
              w.job ? (
                <Link
                  href={`${DASHBOARD_BASE_URL}/dashboard/container-jobs/${w.job.id}`}
                  className="font-semibold text-[var(--primary)] hover:underline"
                >
                  {w.job.jobNumber}
                </Link>
              ) : (
                ''
              )
            }
          />
          <Detail
            wide
            label={t('Last checked')}
            value={w.lastCheckedAt ? ago(w.lastCheckedAt, t) : ''}
          />
        </dl>
      </Panel>

      <Panel
        title={t('Vessel details')}
        action={
          // Linking a vessel by hand needs a Draygo login (not offered by the site API).
          w.vessel && isSignedIn() ? (
            <button
              type="button"
              onClick={() => setLinking(true)}
              className="text-xs font-semibold text-[var(--primary)] hover:underline"
            >
              <T>{'Change vessel'}</T>
            </button>
          ) : null
        }
      >
        {w.vessel ? (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
            <Detail label={t('Vessel')} value={w.vesselName ?? w.vessel.name} />
            <Detail label={t('Voyage')} value={w.voyage} />
            <Detail label={t('MMSI')} value={w.vessel.mmsi} />
            <Detail label={t('Navigation')} value={w.live?.navStatusLabel} />
            <Detail
              label={t('Speed')}
              value={
                w.position?.speed != null ? `${w.position.speed.toFixed(1)} kn` : ''
              }
            />
            <Detail
              label={t('Course')}
              value={
                w.position?.course != null ? `${Math.round(w.position.course)}°` : ''
              }
            />
            <Detail label={t('AIS destination')} value={w.live?.destination} />
            <Detail label={t('AIS ETA')} value={shortDate(w.live?.eta)} />
            <Detail
              wide
              label={t('Last position')}
              value={
                w.position?.at
                  ? `${w.position.latitude.toFixed(4)}, ${w.position.longitude.toFixed(4)} · ${ago(w.position.at, t)}`
                  : ''
              }
            />
          </dl>
        ) : (
          <p className="text-sm text-[var(--muted-foreground)]">
            <T>{'The vessel carrying this container is not known yet.'}</T>
          </p>
        )}
        {issue ? (
          <p className="mt-3 flex items-start gap-2 rounded-lg bg-[rgba(217,138,0,0.1)] px-3 py-2 text-xs text-[#b26f00]">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>{issue}</span>
          </p>
        ) : null}
      </Panel>

      <Panel title={t('Live status')}>
        <div className="flex items-start justify-between gap-2">
          <p className="text-lg font-bold text-[var(--foreground)]">
            {state === 'live'
              ? t('At sea · live AIS')
              : state === 'stale'
                ? t('Last known position')
                : w.vessel
                  ? t('Waiting for the vessel’s AIS signal')
                  : t('Not tracking (vessel unknown)')}
          </p>
          <StatusDot w={w} />
        </div>
        {w.origin || w.destination ? (
          <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
            {w.origin ?? '—'} <ArrowRight className="h-3 w-3" aria-hidden />{' '}
            {w.destination ?? '—'}
          </p>
        ) : null}
        <dl className="mt-3 grid grid-cols-2 gap-2">
          {[
            {
              icon: Gauge,
              l: t('Speed'),
              v: w.position?.speed != null ? `${w.position.speed.toFixed(1)} kn` : '—',
            },
            {
              icon: Compass,
              l: t('Course'),
              v: w.position?.course != null ? `${Math.round(w.position.course)}°` : '—',
            },
            {
              icon: Clock,
              l: t('Last update'),
              v: w.position?.at ? ago(w.position.at, t) : '—',
            },
            { icon: MapPin, l: t('ETA'), v: shortDate(w.eta) || '—' },
          ].map((m) => (
            <div key={m.l} className="rounded-lg bg-[var(--muted)]/50 px-3 py-2">
              <dt className="flex items-center gap-1 text-[11px] font-medium text-[var(--muted-foreground)]">
                <m.icon className="h-3 w-3" aria-hidden /> {m.l}
              </dt>
              <dd className="text-sm font-semibold text-[var(--foreground)] tabular-nums">
                {m.v}
              </dd>
            </div>
          ))}
        </dl>
      </Panel>

      {linking ? (
        <LinkVesselDialog watch={w} onClose={() => setLinking(false)} />
      ) : null}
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
        <T>{'Timeline'}</T>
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
