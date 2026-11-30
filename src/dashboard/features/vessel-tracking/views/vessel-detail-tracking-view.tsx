'use client';

import { T, useI18n } from '@/dashboard/i18n';
import { useMemo } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowLeft, Loader2, Navigation, Radio, RefreshCw } from 'lucide-react';
import { Button } from '@/dashboard/components/ui/button';
import { getErrorMessage } from '@/dashboard/lib/api/error-utils';
import {
  useSetVesselTrackingMutation,
  useVesselDetailQuery,
  type VesselDetail,
} from '../api/vessel-tracking.api';
import { usePermission } from '@/dashboard/hooks/use-permission';
import { useVesselLiveSocket } from '../api/vessel-live.socket';
import { VesselTimeline, ago, stamp } from '../components/vessel-timeline';

const VesselMap = dynamic(() => import('../components/vessel-map'), {
  ssr: false,
  loading: () => (
    <div role="status" className="flex h-full items-center justify-center gap-2">
      <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> <T>{'Loading map...'}</T>
    </div>
  ),
});

const noop = () => undefined;

/** Same panel as the container job tracking page. */
function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  const id = `vessel-${title.toLowerCase().replace(/\W+/g, '-')}`;
  return (
    <section
      aria-labelledby={id}
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
    >
      <h2 id={id} className="mb-2 text-sm font-semibold">
        <T>{title}</T>
      </h2>
      {children}
    </section>
  );
}

function Metric({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-[var(--muted)]/50 px-3 py-2">
      <dt className="text-[11px] font-medium text-[var(--muted-foreground)]">
        <T>{label}</T>
      </dt>
      <dd className="text-sm font-semibold text-[var(--foreground)] tabular-nums">
        {value}
      </dd>
    </div>
  );
}

function Detail({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-medium text-[var(--muted-foreground)]">
        <T>{label}</T>
      </dt>
      <dd className="truncate text-sm text-[var(--foreground)]">{value || '—'}</dd>
    </div>
  );
}

type LiveTone = 'live' | 'stale' | 'waiting' | 'off';

const TONE_STYLE: Record<LiveTone, { dot: string; chip: string; label: string }> = {
  live: {
    dot: 'bg-emerald-500 animate-pulse',
    chip: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    label: 'Live',
  },
  stale: {
    dot: 'bg-amber-500',
    chip: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    label: 'No recent signal',
  },
  waiting: {
    dot: 'bg-sky-500',
    chip: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    label: 'Waiting for AIS',
  },
  off: {
    dot: 'bg-slate-400',
    chip: 'bg-slate-500/15 text-[var(--muted-foreground)]',
    label: 'Not tracking',
  },
};

function liveTone(v: VesselDetail): LiveTone {
  if (!v.mmsi || !v.tracked) return 'off';
  if (!v.lastPositionAt) return 'waiting';
  return v.live ? 'live' : 'stale';
}

const STATUS_COLOR: Record<number, string> = {
  0: '#16a34a',
  8: '#16a34a',
  1: '#d97706',
  5: '#0284c7',
  6: '#dc2626',
};

function timeUntil(
  iso: string | null,
  t: (s: string, v?: Record<string, number>) => string,
) {
  if (!iso) return '—';
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60_000);
  if (minutes <= 0) return t('Due');
  const h = Math.floor(minutes / 60);
  return h ? `${h} h ${minutes % 60} min` : `${minutes} min`;
}

/** Live status: what the vessel is doing, signal freshness, speed and ETA. */
function StatusPanel({ vessel }: { vessel: VesselDetail }) {
  const { t } = useI18n();
  const tone = liveTone(vessel);
  const style = TONE_STYLE[tone];
  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold text-[var(--foreground)]">
            {vessel.navStatusLabel
              ? t(vessel.navStatusLabel)
              : tone === 'off'
                ? t('Not tracking')
                : t('No status yet')}
          </p>
          {vessel.destination ? (
            <p className="text-xs text-[var(--muted-foreground)]">
              <T>{'Next:'}</T> {vessel.destination}
            </p>
          ) : null}
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${style.chip}`}
        >
          <span className={`h-2 w-2 rounded-full ${style.dot}`} aria-hidden />
          <T>{style.label}</T>
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-2">
        <Metric label="ETA" value={vessel.eta ? stamp(vessel.eta) : '—'} />
        <Metric label="Remaining" value={timeUntil(vessel.eta, t)} />
        <Metric
          label="Speed"
          value={vessel.speed !== null ? `${vessel.speed.toFixed(1)} kn` : '—'}
        />
        <Metric
          label="Last update"
          value={vessel.lastPositionAt ? ago(vessel.lastPositionAt, t) : '—'}
        />
      </dl>
      {tone === 'off' && !vessel.mmsi ? (
        <p className="text-[11px] text-[var(--muted-foreground)]">
          <T>{'No MMSI on this vessel: add it on the Vessels page to track it.'}</T>
        </p>
      ) : null}
    </div>
  );
}

/** Last berth → destination, like the job's pickup → delivery progress. */
function VoyageProgress({ vessel }: { vessel: VesselDetail }) {
  const { t } = useI18n();
  const lastMoored = [...vessel.events].reverse().find((e) => e.type === 'moored');
  const departed = [...vessel.events].reverse().find((e) => e.type === 'underway');
  const atBerth = vessel.navStatus === 5;
  const underway = vessel.navStatus === 0 || vessel.navStatus === 8;
  const stops = [
    {
      key: 'origin',
      type: t('Last berth'),
      name: lastMoored ? t('Moored') : '—',
      state: underway ? t('Departed') : atBerth ? t('On site') : t('Pending'),
      when: departed
        ? `${t('Left')} ${stamp(departed.at)}`
        : lastMoored
          ? stamp(lastMoored.at)
          : null,
      done: underway,
      active: atBerth,
    },
    {
      key: 'destination',
      type: t('Destination'),
      name: vessel.destination ?? '—',
      state: underway ? t('Next stop') : t('Pending'),
      when: vessel.eta ? `ETA ${stamp(vessel.eta)}` : null,
      done: false,
      active: underway,
    },
  ];
  return (
    <ol className="relative space-y-4 pl-7">
      <span
        aria-hidden
        className="absolute top-2 bottom-2 left-[9px] w-0.5 bg-[var(--border)]"
      />
      {stops.map((stop) => (
        <li key={stop.key} className="relative">
          <span
            aria-hidden
            className={`absolute top-0.5 -left-7 inline-flex h-5 w-5 items-center justify-center rounded-full border-2 bg-[var(--surface)] ${
              stop.done
                ? 'border-emerald-500'
                : stop.active
                  ? 'border-amber-500'
                  : 'border-[var(--border)]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                stop.done
                  ? 'bg-emerald-500'
                  : stop.active
                    ? 'bg-amber-500'
                    : 'bg-[var(--border)]'
              }`}
            />
          </span>
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-semibold tracking-wide text-[var(--muted-foreground)] uppercase">
              {stop.type}
            </p>
            <span className="text-[11px] font-semibold text-[var(--muted-foreground)]">
              {stop.state}
            </span>
          </div>
          <p className="text-sm font-medium text-[var(--foreground)]">{stop.name}</p>
          {stop.when ? (
            <p className="text-xs text-[var(--muted-foreground)]">{stop.when}</p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

/**
 * One vessel's live tracking, laid out exactly like the container job tracking page: a left
 * column (header, timeline, position, live status, voyage progress, details, containers) and the
 * full-height map with the route on the right.
 */
export function VesselDetailTrackingView({
  vesselId,
  backHref = '/dashboard/vessels',
}: {
  vesselId: string;
  backHref?: string;
}) {
  const { t } = useI18n();
  const query = useVesselDetailQuery(vesselId, 72);
  const setTracking = useSetVesselTrackingMutation(vesselId);
  const canTrack = usePermission('vessel.update');
  const liveIds = useMemo(() => [vesselId], [vesselId]);
  // Live AIS positions over Socket.IO move the marker and extend the track as they arrive.
  useVesselLiveSocket(liveIds);
  const vessel = query.data;
  const vessels = useMemo(() => (vessel ? [vessel] : []), [vessel]);
  const statusColor = navStatusColor(vessel?.navStatus);

  return (
    <div className="flex flex-col gap-4 bg-[var(--background)] lg:h-[calc(100vh-120px)] lg:flex-row">
      <div className="space-y-4 overflow-y-auto pr-1 lg:w-[420px] lg:shrink-0">
        <div>
          <Link
            href={backHref}
            className="mb-2 inline-flex items-center gap-1 text-sm text-[var(--muted-foreground)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden /> <T>{'Back to vessels'}</T>
          </Link>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h1 className="flex items-center gap-2 text-2xl font-bold text-[var(--foreground)]">
                <Navigation className="h-5 w-5 shrink-0" aria-hidden />
                <span className="truncate">{vessel?.name ?? t('Vessel')}</span>
              </h1>
              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-[var(--muted-foreground)]">
                {vessel?.navStatusLabel ? (
                  <span
                    className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-white uppercase"
                    style={{ backgroundColor: statusColor }}
                  >
                    {t(vessel.navStatusLabel)}
                  </span>
                ) : null}
                <span>
                  {[
                    vessel?.imoNumber ? `IMO ${vessel.imoNumber}` : null,
                    vessel?.mmsi ? `MMSI ${vessel.mmsi}` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || t('No MMSI')}
                </span>
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              {vessel?.mmsi && canTrack ? (
                <Button
                  size="sm"
                  variant={vessel.trackingEnabled ? 'primary' : 'secondary'}
                  aria-pressed={vessel.trackingEnabled}
                  disabled={setTracking.isPending}
                  onClick={() => setTracking.mutate(!vessel.trackingEnabled)}
                  title={t(
                    'Every vessel with an MMSI is tracked (up to 50 at a time, open jobs first). Always track keeps this one in that list.',
                  )}
                >
                  <Radio className="mr-1 h-4 w-4" aria-hidden />
                  {vessel.trackingEnabled ? t('Always tracked') : t('Always track')}
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="secondary"
                onClick={() => void query.refetch()}
              >
                <RefreshCw className="mr-1 h-4 w-4" aria-hidden /> <T>{'Refresh'}</T>
              </Button>
            </div>
          </div>
        </div>

        {query.isLoading ? (
          <p role="status" className="text-sm text-[var(--muted-foreground)]">
            <T>{'Loading...'}</T>
          </p>
        ) : query.isError || !vessel ? (
          <div role="alert" className="space-y-2 text-sm">
            <p>{getErrorMessage(query.error)}</p>
            <Button size="sm" variant="secondary" onClick={() => void query.refetch()}>
              <T>{'Try again'}</T>
            </Button>
          </div>
        ) : (
          <VesselTrackingSections vessel={vessel} />
        )}
      </div>

      <div className="relative min-h-[400px] flex-1 overflow-hidden rounded-xl border border-[var(--border)]">
        {vessel ? (
          <VesselMap
            vessels={vessels}
            selectedId={vessel.id}
            track={vessel.track}
            onSelect={noop}
          />
        ) : (
          <div role="status" className="flex h-full items-center justify-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden />{' '}
            <T>{'Loading map...'}</T>
          </div>
        )}
        <NoPositionNotice vessel={vessel} />
      </div>
    </div>
  );
}

/** Notice over the map when the vessel has no AIS position yet. */
export function NoPositionNotice({ vessel }: { vessel?: VesselDetail | null }) {
  const { t } = useI18n();
  if (!vessel || vessel.latitude !== null) return null;
  return (
    <p className="absolute top-3 left-1/2 z-10 -translate-x-1/2 rounded-md border border-amber-300 bg-amber-50 px-3 py-1 text-xs text-amber-900 shadow">
      {vessel.mmsi
        ? t('Vessel position not found (no AIS report yet).')
        : t('This vessel has no MMSI number, so it cannot be tracked.')}
    </p>
  );
}

/** Status pill colour for an AIS navigation status (same pill as the job status). */
export function navStatusColor(navStatus: number | null | undefined): string {
  return navStatus !== null && navStatus !== undefined
    ? (STATUS_COLOR[navStatus] ?? '#64748b')
    : '#64748b';
}

/**
 * The container-tracking left column for one vessel: timeline, position, live status, voyage
 * progress, details and the containers on board.
 */
export function VesselTrackingSections({
  vessel,
  jobBasePath = '/dashboard/container-jobs',
}: {
  vessel: VesselDetail;
  jobBasePath?: string;
}) {
  const { t } = useI18n();
  return (
    <>
      <section
        aria-label={t('Timeline')}
        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
      >
        <div className="mb-5">
          <h2 className="text-xl font-semibold text-[var(--foreground)]">
            <T>{'Timeline'}</T>
          </h2>
          <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
            {[vessel.name, vessel.mmsi ? `MMSI ${vessel.mmsi}` : null]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <VesselTimeline vessel={vessel} />
      </section>

      <Panel title="Vessel position">
        {vessel.latitude !== null && vessel.longitude !== null ? (
          <dl className="space-y-2 text-sm">
            <div>
              <dt className="text-xs text-[var(--muted-foreground)]">
                <T>{'Position'}</T>
              </dt>
              <dd>
                {vessel.latitude.toFixed(5)}, {vessel.longitude.toFixed(5)}
                {vessel.speed !== null ? ` · ${vessel.speed.toFixed(1)} kn` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--muted-foreground)]">
                <T>{'Updated'}</T>
              </dt>
              <dd>{vessel.lastPositionAt ? stamp(vessel.lastPositionAt) : '—'}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-[var(--muted-foreground)]">
            {vessel.mmsi
              ? t('Vessel position not found (no AIS report yet).')
              : t('This vessel has no MMSI number, so it cannot be tracked.')}
          </p>
        )}
      </Panel>

      <Panel title="Live status">
        <StatusPanel vessel={vessel} />
      </Panel>

      <Panel title="Voyage progress">
        <VoyageProgress vessel={vessel} />
      </Panel>

      <Panel title="Vessel details">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Detail label="Name" value={vessel.name} />
          <Detail label="IMO" value={vessel.imoNumber} />
          <Detail label="MMSI" value={vessel.mmsi} />
          <Detail
            label="Course"
            value={vessel.course !== null ? `${Math.round(vessel.course)}°` : ''}
          />
          <Detail label="Destination" value={vessel.destination} />
          <Detail label="ETA" value={vessel.eta ? stamp(vessel.eta) : ''} />
          <Detail label="Track points (72 h)" value={String(vessel.track.length)} />
          <Detail label="Open jobs" value={String(vessel.openJobs)} />
        </dl>
      </Panel>

      <Panel title="Containers on board">
        {vessel.jobs.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">
            <T>{'No jobs of yours on this vessel.'}</T>
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {vessel.jobs.map((job) => (
              <li
                key={job.id}
                className="flex items-center justify-between gap-3 py-2 text-sm"
              >
                <Link
                  href={`${jobBasePath}/${job.id}/tracking`}
                  className="font-semibold text-[var(--foreground)] hover:underline"
                >
                  {job.jobNumber}
                </Link>
                <span className="truncate text-[var(--muted-foreground)]">
                  {job.containerNumber ?? '—'}
                </span>
                <span className="shrink-0 text-xs text-[var(--muted-foreground)] uppercase">
                  {job.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
