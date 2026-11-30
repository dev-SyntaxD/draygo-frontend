'use client';

// Website copy of apps/dashboard features/container-jobs/views/container-job-tracking-view.tsx,
// opened from the public load board. Same layout and parts: timeline, driver position, live status,
// trip progress, job details, people and the route map.
//
// Website differences:
// - No prices anywhere (the dashboard's Detention panel, which shows charges, is left out).
// - Tracking data (GET /tracking/jobs/:id/*) and the full job (GET /jobs/:id) are only read for a
//   signed-in visitor, and only the job's own parties get them from the API. Everyone else sees the
//   load board's public data for the job: both stops, the planned route (public POST
//   /routes/calculate), dates, type and weight, with "No driver assigned yet" / "Not tracking".
import Link from 'next/link';
import { useMemo } from 'react';
import { ArrowLeft, Loader2, Mail, Navigation, Phone, RefreshCw, User } from 'lucide-react';
import { T } from '@/dashboard/i18n';
import { useAuth } from '@/components/auth';
import { Button } from '@/dashboard/components/ui/button';
import { QuoteCalculatorRouteMap } from '@/dashboard/features/quote-calculator/components/quote-calculator-route-map';
import { useCalculateRouteQuery } from '@/dashboard/features/quote-calculator/api/routes.queries';
import {
  useDriverPositionQuery,
  useTrackingEventsQuery,
  useTrackingHistoryQuery,
  useTrackingLatestQuery,
  type DriverPosition,
  type TrackingEvent,
  type TrackingLatest,
  type TrackingStopView,
} from '../api/tracking.api';
import { useJobDetailQuery } from '../api/container-jobs.queries';
import type { JobDetail, JobParty } from '../api/container-jobs.api';
import { TrackingTimeline } from '../components/tracking-timeline';

const STATUS_TEXT: Record<string, string> = {
  NOT_TRACKING: 'Not tracking (job is not active)',
  AWAITING_SIGNAL: 'Waiting for the driver’s first location',
  EN_ROUTE: 'En route',
  ROUTE_COMPLETED: 'Route completed',
  // Website: the job is on the road, but its live tracking is only shared with the job's parties.
  LIVE_FOR_PARTIES: 'On the road (live tracking for the job’s parties)',
};

function trackingStatusText(status: string): string {
  if (STATUS_TEXT[status]) return STATUS_TEXT[status];
  if (status.startsWith('EN_ROUTE_TO_')) {
    return `En route to ${status.slice('EN_ROUTE_TO_'.length).toLowerCase()}`;
  }
  if (status.startsWith('AT_')) return `At ${status.slice(3).toLowerCase()}`;
  return status;
}

function duration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  return h ? `${h} h ${m} min` : `${m} min`;
}

function Panel({
  title,
  loading = false,
  children,
}: {
  title: string;
  loading?: boolean;
  children: React.ReactNode;
}) {
  const id = `tracking-${title.toLowerCase().replace(/\W+/g, '-')}`;
  return (
    <section
      aria-labelledby={id}
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
    >
      <h2 id={id} className="mb-2 text-sm font-semibold">
        <T>{title}</T>
      </h2>
      {loading ? (
        <p role="status" className="text-sm text-[var(--muted-foreground)]">
          <T>{'Loading...'}</T>
        </p>
      ) : (
        children
      )}
    </section>
  );
}

function shortTime(value?: string | null): string {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
}

function sinceText(iso: string, nowMs: number): string {
  const min = Math.max(0, Math.round((nowMs - new Date(iso).getTime()) / 60_000));
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
}

type LiveTone = 'live' | 'stale' | 'waiting' | 'off';

function liveTone(latest: TrackingLatest): LiveTone {
  if (!latest.trackingActive) return 'off';
  if (!latest.position) return 'waiting';
  return latest.stale ? 'stale' : 'live';
}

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
    label: 'Waiting for GPS',
  },
  off: {
    dot: 'bg-slate-400',
    chip: 'bg-slate-500/15 text-[var(--muted-foreground)]',
    label: 'Not tracking',
  },
};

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

/** Live status: where the truck is in the trip, its speed, signal freshness and ETA. */
function StatusPanel({ latest }: { latest: TrackingLatest }) {
  const tone = liveTone(latest);
  const style = TONE_STYLE[tone];
  const nowMs = latest.position ? new Date(latest.position.receivedAt).getTime() : 0;
  const speed =
    latest.position?.speedMps != null
      ? `${Math.round(latest.position.speedMps * 2.237)} mph`
      : '—';
  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold text-[var(--foreground)]">
            {trackingStatusText(latest.status)}
          </p>
          {latest.nextStop ? (
            <p className="text-xs text-[var(--muted-foreground)]">
              <T>{'Next:'}</T> {latest.nextStop.type.toLowerCase()} ·{' '}
              {latest.nextStop.name ?? '—'}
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
        <Metric
          label="ETA"
          value={
            latest.eta
              ? new Date(latest.eta.etaAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '—'
          }
        />
        <Metric
          label="Remaining"
          value={
            latest.eta
              ? `${(latest.eta.distanceMeters / 1609.34).toFixed(1)} mi · ${duration(
                  latest.eta.durationSeconds,
                )}`
              : '—'
          }
        />
        <Metric label="Speed" value={speed} />
        <Metric
          label="Last update"
          value={
            latest.position
              ? `${shortTime(latest.position.recordedAt)} (${sinceText(
                  latest.position.recordedAt,
                  nowMs,
                )})`
              : '—'
          }
        />
      </dl>
      {latest.eta ? (
        <p className="text-[11px] text-[var(--muted-foreground)]">
          <T>{'ETA'}</T> {latest.eta.confidence} <T>{'confidence ·'}</T>{' '}
          {latest.eta.provider}
        </p>
      ) : null}
    </div>
  );
}

/** Pickup -> delivery timeline with arrival/departure times from the stop events. */
function TripProgress({
  latest,
  events,
}: {
  latest: TrackingLatest;
  events: TrackingEvent[];
}) {
  const at = (stopKey: string, type: TrackingEvent['type']) =>
    events.find((e) => e.stopKey === stopKey && e.type === type)?.occurredAt ?? null;
  return (
    <ol className="relative space-y-4 pl-7">
      <span
        aria-hidden
        className="absolute top-2 bottom-2 left-[9px] w-0.5 bg-[var(--border)]"
      />
      {latest.stops.map((stop) => {
        const arrived = at(stop.key, 'ARRIVED');
        const departed = at(stop.key, 'DEPARTED');
        const state = stop.departed
          ? 'Departed'
          : stop.inside
            ? 'On site'
            : stop.arrived
              ? 'Arrived'
              : latest.nextStop?.key === stop.key
                ? 'Next stop'
                : 'Pending';
        const done = stop.departed;
        const active = stop.inside || stop.arrived || latest.nextStop?.key === stop.key;
        return (
          <li key={stop.key} className="relative">
            <span
              aria-hidden
              className={`absolute top-0.5 -left-7 inline-flex h-5 w-5 items-center justify-center rounded-full border-2 bg-[var(--surface)] ${
                done
                  ? 'border-emerald-500'
                  : active
                    ? 'border-amber-500'
                    : 'border-[var(--border)]'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  done ? 'bg-emerald-500' : active ? 'bg-amber-500' : 'bg-[var(--border)]'
                }`}
              />
            </span>
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold tracking-wide text-[var(--muted-foreground)] uppercase">
                {stop.type.toLowerCase()}
              </p>
              <span className="text-[11px] font-semibold text-[var(--muted-foreground)]">
                {state}
              </span>
            </div>
            <p className="text-sm font-medium text-[var(--foreground)]">
              {stop.name ?? '—'}
            </p>
            {arrived || departed ? (
              <p className="text-xs text-[var(--muted-foreground)]">
                {arrived ? `Arrived ${shortTime(arrived)}` : ''}
                {arrived && departed ? ' · ' : ''}
                {departed ? `Left ${shortTime(departed)}` : ''}
              </p>
            ) : null}
          </li>
        );
      })}
    </ol>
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

function Person({
  role,
  party,
  hidden = false,
}: {
  role: string;
  party?: JobParty | null;
  /** Someone is on the job, but the API shares who only with the job's parties. */
  hidden?: boolean;
}) {
  if (!party) {
    return (
      <div className="flex items-center gap-3">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--muted)] text-[var(--muted-foreground)]">
          <User className="h-4 w-4" aria-hidden />
        </span>
        <div>
          <p className="text-[11px] font-medium text-[var(--muted-foreground)]">{role}</p>
          <p className="text-sm text-[var(--muted-foreground)]">
            <T>{hidden ? 'Shown to the job’s parties' : 'Not assigned'}</T>
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3">
      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-xs font-bold text-[var(--primary-foreground)]">
        {(party.name || '?')
          .split(/\s+/)
          .slice(0, 2)
          .map((p) => p[0]?.toUpperCase())
          .join('')}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-[var(--muted-foreground)]">{role}</p>
        <p className="truncate text-sm font-semibold text-[var(--foreground)]">
          {party.name}
        </p>
      </div>
      <div className="flex shrink-0 gap-1">
        {party.phone ? (
          <a
            href={`tel:${party.phone.replace(/[^\d+]/g, '')}`}
            aria-label={`Call ${party.name}`}
            title={party.phone}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] !text-[var(--foreground)] hover:bg-[var(--muted)]"
          >
            <Phone className="h-4 w-4" aria-hidden />
          </a>
        ) : null}
        {party.email ? (
          <a
            href={`mailto:${party.email}`}
            aria-label={`Email ${party.name}`}
            title={party.email}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] !text-[var(--foreground)] hover:bg-[var(--muted)]"
          >
            <Mail className="h-4 w-4" aria-hidden />
          </a>
        ) : null}
      </div>
    </div>
  );
}

function driverPositionMissing(
  data: DriverPosition | undefined,
  progress: number,
  canTrack: boolean,
): string {
  if (data && data.driverId) {
    return 'Driver position not found (device offline or no location yet).';
  }
  if (progress === 0) return 'No driver assigned yet.';
  if (progress >= 6) return 'Job completed. The driver is no longer tracked.';
  // A driver is on the job, but the API shares the live GPS only with the job's parties.
  return canTrack
    ? 'Driver position not found (device offline or no location yet).'
    : 'Live driver position is shown to the job’s shipper, carrier and driver.';
}

function DriverPositionPanel({ data }: { data: DriverPosition }) {
  const p = data.position;
  if (!p) return null;
  return (
    <dl className="space-y-2 text-sm">
      <div>
        <dt className="text-xs text-[var(--muted-foreground)]">
          <T>{'Device'}</T>
        </dt>
        <dd className="font-medium">{p.deviceName || `#${p.deviceId}`}</dd>
      </div>
      <div>
        <dt className="text-xs text-[var(--muted-foreground)]">
          <T>{'Position'}</T>
        </dt>
        <dd>
          {p.lat.toFixed(5)}, {p.lng.toFixed(5)} · {Math.round(p.speedMps * 2.237)}{' '}
          <T>{'mph'}</T>
        </dd>
      </div>
      <div>
        <dt className="text-xs text-[var(--muted-foreground)]">
          <T>{'Updated'}</T>
        </dt>
        <dd>{shortTime(p.recordedAt)}</dd>
      </div>
    </dl>
  );
}

/** "Elizabeth, NJ" from a long pickup address ("Elizabeth, NJ, 5080 McLester St, ..."). */
function placeName(address?: string | null): string | null {
  if (!address) return null;
  const parts = address.split(',').map((p) => p.trim()).filter(Boolean);
  return parts.slice(0, 2).join(', ') || address;
}

/** The two stops from the job's own coordinates, when the tracking API has none to give. */
function stopsFromJob(j: JobDetail | null): TrackingStopView[] {
  if (!j?.originCoords) return [];
  const stops: TrackingStopView[] = [
    {
      key: 'pickup',
      type: 'PICKUP',
      name: placeName(j.pickupAddress),
      lat: j.originCoords.lat,
      lng: j.originCoords.lng,
      radiusM: 0,
      arrived: false,
      departed: false,
      inside: false,
    },
  ];
  if (j.destinationCoords) {
    stops.push({
      key: 'delivery',
      type: 'DELIVERY',
      name:
        [j.dropoffCity, j.dropoffState].filter(Boolean).join(', ') ||
        placeName(j.dropoffAddress),
      lat: j.destinationCoords.lat,
      lng: j.destinationCoords.lng,
      radiusM: 0,
      arrived: false,
      departed: false,
      inside: false,
    });
  }
  return stops;
}

/** How far a job status is along the trip (same ladder as the timeline). */
const PROGRESS: Record<string, number> = {
  pending: 0, available: 0, assigned: 1, reassigned: 1, schedule: 1, started: 2,
  interminal: 3, intransit: 4, warehouse: 5, fumigation: 5, outterminal: 5,
  return_terminal: 5, complete: 6, completed: 6, client_paying: 6, client_paid: 6,
};
const progressOf = (status?: string | null) =>
  PROGRESS[(status ?? '').toLowerCase().replace(/\s+/g, '_')] ?? 0;

/** Stop states from the job status when the tracking API gives none (stops are pickup, delivery). */
function stopsAtProgress(stops: TrackingStopView[], progress: number): TrackingStopView[] {
  return stops.map((stop, i) => {
    const isPickup = i === 0;
    const arrived = isPickup ? progress >= 3 : progress >= 5;
    const departed = isPickup ? progress >= 4 : progress >= 6;
    return { ...stop, arrived, departed, inside: arrived && !departed };
  });
}

const titleCase = (v?: string | null) =>
  v ? v.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '';

/**
 * Tracking screen for one load board job. `boardJob` is the job as the load board listed it (public
 * data); `signedIn` allows the authenticated reads.
 */
export function JobTrackingView({
  jobId,
  boardJob,
  signedIn,
  backHref = '/load-board',
}: {
  jobId: string;
  boardJob: JobDetail | null;
  signedIn: boolean;
  backHref?: string;
}) {
  const { openLogin } = useAuth();
  const job = useJobDetailQuery(signedIn ? jobId : null);
  const latest = useTrackingLatestQuery(jobId, signedIn);
  const history = useTrackingHistoryQuery(jobId, signedIn);
  const events = useTrackingEventsQuery(jobId, signedIn);
  const driver = useDriverPositionQuery(jobId, signedIn);

  // The full job when the API gives it, else the load board's copy.
  const j: JobDetail | null = job.data ?? boardJob;

  const live = driver.data?.position;
  const truckLocation = useMemo(
    () =>
      live
        ? {
            latitude: live.lat,
            longitude: live.lng,
            label: `Updated ${new Date(live.recordedAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}`,
          }
        : undefined,
    [live],
  );

  // The job's real status drives everything the tracking API does not give this visitor.
  const jobStatusValue =
    j?.statusPlace ?? (j && typeof j.status === 'object' && j.status ? j.status.value : null);
  const progress = progressOf(latest.data?.jobStatus ?? jobStatusValue);
  // Live tracking is readable when the API returned it (the job's parties, signed in).
  const canTrack = !!latest.data;

  // Tracking's own stops/status when visible, else the same view built from the job's status.
  const jobStops = useMemo(() => stopsAtProgress(stopsFromJob(j), progress), [j, progress]);
  const fallbackNext =
    progress >= 6 ? null : progress >= 4 ? (jobStops[1] ?? null) : (jobStops[0] ?? null);
  const status: TrackingLatest = latest.data ?? {
    jobId,
    jobStatus: jobStatusValue ?? '',
    trackingActive: false,
    status:
      progress >= 6
        ? 'ROUTE_COMPLETED'
        : progress >= 2
          ? 'LIVE_FOR_PARTIES'
          : 'NOT_TRACKING',
    stale: false,
    position: null,
    currentStop: null,
    nextStop: fallbackNext,
    eta: null,
    stops: jobStops,
  };
  const stops = status.stops.length ? status.stops : jobStops;
  const first = stops[0];
  const last = stops.length > 1 ? stops[stops.length - 1] : undefined;

  const points = (history.data?.points ?? []).map((p) => ({
    latitude: p.lat,
    longitude: p.lng,
  }));
  if (latest.data?.position) {
    points.push({
      latitude: latest.data.position.lat,
      longitude: latest.data.position.lng,
    });
  }

  // Planned route between the stops (public route API) when the job has no recorded GPS track.
  const needPlanned = points.length < 2 && !(j?.routePoints?.length ?? 0);
  const planned = useCalculateRouteQuery({
    origin: first ? `${first.lat},${first.lng}` : '',
    destination: last ? `${last.lat},${last.lng}` : '',
    tripType: 'one',
    enabled: needPlanned && !!first && !!last,
  });
  const plannedRoute =
    j?.routePoints?.length
      ? j.routePoints
      : ((planned.data?.data?.forward?.points ?? planned.data?.data?.route?.points ?? []) as Array<{
          latitude: number;
          longitude: number;
        }>);

  const refreshAll = () => {
    if (!signedIn) return;
    void job.refetch();
    void latest.refetch();
    void history.refetch();
    void events.refetch();
    void driver.refetch();
  };

  const jobNumber = j?.jobNumber || `DRA-${jobId}`;
  const jobStatus =
    j && typeof j.status === 'object' && j.status
      ? j.status
      : { label: titleCase(j?.statusPlace), color: '' };
  const parties = job.data;
  const loadingJob = !j && job.isLoading;

  return (
    <div className="flex flex-col gap-4 bg-[var(--background)] lg:h-[calc(100vh-120px)] lg:flex-row">
      <div className="space-y-4 overflow-y-auto pr-1 lg:w-[420px] lg:shrink-0">
        <div>
          <Link
            href={backHref}
            className="mb-2 inline-flex items-center gap-1 text-sm text-[var(--muted-foreground)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden /> <T>{'Back to load board'}</T>
          </Link>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h1 className="flex items-center gap-2 text-2xl font-bold text-[var(--foreground)]">
                <Navigation className="h-5 w-5" aria-hidden /> {jobNumber}
              </h1>
              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-[var(--muted-foreground)]">
                {jobStatus.label ? (
                  <span
                    className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-white"
                    style={{ backgroundColor: jobStatus.color || '#64748b' }}
                  >
                    {jobStatus.label}
                  </span>
                ) : null}
                <span>{j?.containerNumber || 'No container #'}</span>
              </p>
            </div>
            <Button size="sm" variant="secondary" onClick={refreshAll} disabled={!signedIn}>
              <RefreshCw className="mr-1 h-4 w-4" aria-hidden /> <T>{'Refresh'}</T>
            </Button>
          </div>
        </div>

        {!signedIn && progress >= 1 && progress < 6 ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm">
            <span className="text-[var(--muted-foreground)]">
              <T>{'Live GPS, ETA and stop events are shared with the job’s shipper, carrier and driver.'}</T>
            </span>
            <Button size="sm" onClick={() => openLogin('Sign in with the Draygo account on this job to see its live tracking.')}>
              <T>{'Sign in'}</T>
            </Button>
          </div>
        ) : null}

        <section
          aria-label="Timeline"
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
        >
          <TrackingTimeline
            jobId={jobId}
            jobNumber={jobNumber}
            containerNumber={j?.containerNumber ?? null}
            stopEvents={events.data ?? []}
            currentStatus={latest.data?.jobStatus ?? j?.statusPlace ?? null}
            createdAt={j?.createdAt ?? null}
            updatedAt={j?.updatedAt ?? null}
            loadJobEvents={signedIn}
            driverName={
              parties
                ? ([
                    parties.assignedDriver?.name,
                    typeof parties.driver === 'string'
                      ? parties.driver
                      : parties.driver?.name,
                  ].find(Boolean) ?? null)
                : null
            }
            milestones={
              parties
                ? {
                    startJob: parties.startJob,
                    terminal_in: parties.terminal_in,
                    terminal_out: parties.terminal_out,
                    warehouse_in: parties.warehouse_in,
                    warehouse_out: parties.warehouse_out,
                    return_terminal: parties.return_terminal,
                    job_completed: parties.job_completed,
                  }
                : null
            }
          />
        </section>

        <Panel title="Driver position" loading={signedIn && driver.isLoading}>
          {driver.data?.position ? (
            <DriverPositionPanel data={driver.data} />
          ) : (
            <p className="text-sm text-[var(--muted-foreground)]">
              {driverPositionMissing(driver.data, progress, canTrack)}
            </p>
          )}
        </Panel>

        <Panel title="Live status" loading={signedIn && latest.isLoading}>
          <StatusPanel latest={{ ...status, stops }} />
        </Panel>

        <Panel title="Trip progress" loading={signedIn && latest.isLoading}>
          {stops.length ? (
            <TripProgress latest={{ ...status, stops }} events={events.data ?? []} />
          ) : (
            <p className="text-sm text-[var(--muted-foreground)]">
              <T>{'This job has no stops with coordinates yet.'}</T>
            </p>
          )}
        </Panel>

        <Panel title="Job details" loading={loadingJob}>
          {j ? (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
              <div className="col-span-2">
                <Detail label="Pickup" value={j.pickupAddress} />
              </div>
              <div className="col-span-2">
                <Detail
                  label="Drop-off"
                  value={
                    j.dropoffAddress ||
                    [j.dropoffCity, j.dropoffState].filter(Boolean).join(', ')
                  }
                />
              </div>
              <Detail
                label="Pickup date"
                value={[j.pickupDate, j.pickupTime].filter(Boolean).join(' ')}
              />
              <Detail
                label="Drop-off date"
                value={[j.dropoffDate, j.dropoffTime].filter(Boolean).join(' ')}
              />
              <Detail
                label="Distance"
                value={Number(j.distance) > 0 ? `${j.distance} mi` : ''}
              />
              <Detail label="Load type" value={titleCase(j.loadType)} />
              <Detail label="Container #" value={j.containerNumber} />
              <Detail
                label="Gross weight"
                value={
                  Number(j.grossWeight) > 0
                    ? `${Number(j.grossWeight).toLocaleString('en-US')} lb`
                    : ''
                }
              />
            </dl>
          ) : (
            <p className="text-sm text-[var(--muted-foreground)]">
              <T>{'This job is not on the load board any more.'}</T>
            </p>
          )}
        </Panel>

        <Panel title="People" loading={loadingJob}>
          <div className="space-y-3">
            <Person
              role="Driver"
              party={parties?.assignedDriver}
              hidden={!parties?.assignedDriver && progress >= 2}
            />
            <Person
              role="Carrier"
              party={parties?.assignedCarrier}
              hidden={!parties?.assignedCarrier && progress >= 1}
            />
          </div>
        </Panel>
      </div>

      <div className="relative min-h-[400px] flex-1 overflow-hidden rounded-xl border border-[var(--border)]">
        {!(signedIn && driver.isLoading) && !live && first ? (
          <p
            role="status"
            className="absolute top-3 left-1/2 z-[1100] -translate-x-1/2 rounded-md bg-amber-100 px-3 py-1.5 text-xs font-medium text-amber-900 shadow"
          >
            {driverPositionMissing(driver.data, progress, canTrack)}
          </p>
        ) : null}
        {(signedIn && (latest.isLoading || history.isLoading)) || loadingJob ? (
          <div role="status" className="flex h-full items-center justify-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> <T>{'Loading map...'}</T>
          </div>
        ) : !first ? (
          <div className="flex h-full items-center justify-center p-6 text-sm text-[var(--muted-foreground)]">
            <T>{'This job has no stops with coordinates to show on the map.'}</T>
          </div>
        ) : (
          <QuoteCalculatorRouteMap
            height="100%"
            forwardPoints={points.length > 1 ? points : plannedRoute}
            terminalLocation={{ latitude: first.lat, longitude: first.lng }}
            deliveryLocation={last ? { latitude: last.lat, longitude: last.lng } : undefined}
            pickupLabel={first.name ?? 'Pickup'}
            dropoffLabel={last?.name ?? 'Delivery'}
            truckLocation={truckLocation}
          />
        )}
      </div>
    </div>
  );
}
