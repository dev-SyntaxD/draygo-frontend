'use client';

import { useMemo } from 'react';
import { useI18n } from '@/dashboard/i18n';
import { useJobEventsQuery } from '../api/container-jobs.queries';
import type { JobEvent } from '../api/container-jobs.api';
import type {
  TrackingDetention,
  TrackingEvent,
  TrackingStopType,
} from '../api/tracking.api';

/**
 * Mobile-style job timeline: oldest first, colored dots (green = milestone, blue =
 * geofence / document, amber = detention, red = problem), caps timestamp, empty
 * upcoming “Delivered & POD” when the job is still open.
 */
type Tone = 'milestone' | 'current' | 'info' | 'detention' | 'problem' | 'upcoming';

/** Where the whole trip stands (header pill). */
export type TimelineState = 'in_progress' | 'completed' | 'cancelled';

interface Entry {
  id: string;
  at: string | null;
  tone: Tone;
  title: string;
  subtitle: string | null;
  /** Extra tag after the time, e.g. GEOFENCE. */
  source: string | null;
}

/** Job status timestamps stamped when the trip hits each stop. */
export interface JobTimelineMilestones {
  startJob?: string | null;
  terminal_in?: string | null;
  terminal_out?: string | null;
  warehouse_in?: string | null;
  warehouse_out?: string | null;
  return_terminal?: string | null;
  job_completed?: string | null;
}

type Translate = (text: string, vars?: Record<string, string | number>) => string;

const DOT: Record<Tone, string> = {
  milestone: 'bg-[#22c55e] border-[#22c55e]',
  current: 'bg-[var(--surface)] border-[#f97316] ring-4 ring-[#f97316]/25',
  info: 'bg-[#0ea5e9] border-[#0ea5e9]',
  detention: 'bg-[#facc15] border-[#facc15]',
  problem: 'bg-[#ef4444] border-[#ef4444]',
  upcoming: 'bg-transparent border-[var(--border)]',
};

const LINE: Record<Tone, string> = {
  milestone: 'bg-[#22c55e]',
  current: 'bg-[var(--border)]',
  info: 'bg-[#0ea5e9]',
  detention: 'bg-[#facc15]',
  problem: 'bg-[#ef4444]',
  upcoming: 'bg-[var(--border)]',
};

const STOP_LABELS: Record<TrackingStopType, string> = {
  PICKUP: 'Pickup',
  WAYPOINT: 'Stop',
  DELIVERY: 'Delivery',
  RETURN: 'Return',
};

/** Job status → the phrase the app uses. */
const STATUS_TITLES: Record<string, string> = {
  pending: 'Waiting for a carrier',
  available: 'Open for carriers',
  assigned: 'Carrier assigned',
  reassigned: 'Carrier reassigned',
  schedule: 'Pickup scheduled',
  started: 'Driver en route to pickup',
  interminal: 'Arrived at pickup',
  outterminal: 'Left the terminal with the container',
  intransit: 'Container picked up · in transit',
  warehouse: 'Arrived at delivery',
  fumigation: 'At fumigation',
  return_terminal: 'Returning the empty container',
  complete: 'Delivered & POD',
  completed: 'Job completed',
  incomplete: 'Marked incomplete',
  void: 'Job voided',
  cancelled: 'Job cancelled',
  client_paying: 'Invoice sent',
  client_paid: 'Invoice paid',
};

const PROBLEM_STATUSES = new Set(['cancelled', 'void', 'incomplete']);
function normalizeStatus(value: string | null | undefined): string {
  return (value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

function statusTitle(status: string, t: Translate): string {
  const key = normalizeStatus(status);
  // in_transit from some payloads → intransit
  const compact = key.replace(/_/g, '');
  const mapped =
    STATUS_TITLES[key] ??
    STATUS_TITLES[compact] ??
    (compact === 'intransit' ? STATUS_TITLES.intransit : undefined);
  return mapped ? t(mapped) : t('Status changed');
}

function jobEntry(event: JobEvent, t: Translate): Entry | null {
  const who = event.actor?.name ?? null;
  const base = { id: `job-${event.id}`, at: event.at, source: null };
  const type = event.type;
  const toStatus = normalizeStatus(event.toStatus);

  if (type === 'created') {
    return { ...base, tone: 'milestone', title: t('Shipment booked'), subtitle: who };
  }

  if (type === 'status_changed' || (type === 'updated' && toStatus)) {
    return {
      ...base,
      tone: PROBLEM_STATUSES.has(toStatus) ? 'problem' : 'milestone',
      title: statusTitle(toStatus || event.label || '', t),
      subtitle: who,
    };
  }

  switch (type) {
    case 'driver_assigned':
      return { ...base, tone: 'milestone', title: t('Driver assigned'), subtitle: who };
    case 'driver_accepted':
      return {
        ...base,
        tone: 'milestone',
        title: t('Driver accepted the load'),
        subtitle: who,
      };
    case 'driver_rejected':
      return {
        ...base,
        tone: 'problem',
        title: t('Driver declined the load'),
        subtitle: who,
      };
    case 'driver_unassigned':
      return {
        ...base,
        tone: 'problem',
        title: t('Driver was unassigned'),
        subtitle: who,
      };
    case 'dispatchers_updated':
      return { ...base, tone: 'info', title: t('Dispatchers updated'), subtitle: who };
    case 'document_uploaded': {
      const docType =
        typeof event.metadata?.documentType === 'string'
          ? event.metadata.documentType.toUpperCase()
          : null;
      return {
        ...base,
        tone: 'info',
        title: t('Document uploaded'),
        subtitle: [docType, who].filter(Boolean).join(' · ') || null,
      };
    }
    case 'document_deleted':
      return { ...base, tone: 'info', title: t('Document removed'), subtitle: who };
    case 'cancelled':
      return {
        ...base,
        tone: 'problem',
        title: t('Job cancelled'),
        subtitle: [who, event.notes].filter(Boolean).join(' · ') || null,
      };
    default:
      if (event.label) {
        return {
          ...base,
          tone: 'info',
          title: event.label,
          subtitle: who,
        };
      }
      return null;
  }
}

function geofenceEntry(event: TrackingEvent, t: Translate): Entry {
  const stop = t(STOP_LABELS[event.stopType]);
  const place = event.stopName ?? stop;
  return {
    id: `stop-${event.id}`,
    at: event.occurredAt,
    tone: 'info',
    title:
      event.type === 'ARRIVED'
        ? t('Entered {place} geofence', { place })
        : t('Left {place}', { place }),
    subtitle: stop,
    source: t('Geofence'),
  };
}

function detentionEntries(
  detention: TrackingDetention | undefined,
  t: Translate,
): Entry[] {
  if (!detention) return [];
  const money = (value: string) => {
    const amount = Number(value);
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: detention.currency,
        currencyDisplay: 'narrowSymbol',
        minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `${detention.currency} ${value}`;
    }
  };
  return detention.stops
    .filter((stop) => stop.detentionStartsAt && stop.billableSeconds > 0)
    .map((stop) => {
      const running = !stop.departedAt;
      const place = stop.stopName ?? t(STOP_LABELS[stop.stopType]);
      return {
        id: `detention-${stop.stopKey}`,
        at: stop.detentionStartsAt,
        tone: 'detention' as const,
        title: t('Detention at {place}', { place }),
        subtitle: `${t('{rate}/hr', { rate: money(detention.ratePerHour) })} · ${
          running ? t('running') : money(stop.charge)
        }`,
        source: null,
      };
    });
}

/**
 * The trip as fixed steps, like the app. Each job status maps to how far along the ladder the job
 * is; every step up to there is done (green), the rest are upcoming (grey). A step shows its time
 * (and who) when a status event or timestamp column recorded it, and no time otherwise.
 */
interface LadderStep {
  key: string;
  title: string;
  /** Statuses whose event / timestamp marks this step. */
  statuses: string[];
  stamp?: keyof JobTimelineMilestones;
  /** Driver steps show the driver's name when no event names someone. */
  driverStep?: boolean;
}

const LADDER: LadderStep[] = [
  { key: 'booked', title: 'Shipment booked', statuses: [] },
  {
    key: 'assigned',
    title: 'Carrier assigned',
    statuses: ['assigned', 'reassigned', 'schedule'],
  },
  {
    key: 'started',
    title: 'Driver en route to pickup',
    statuses: ['started'],
    stamp: 'startJob',
    driverStep: true,
  },
  {
    key: 'pickup',
    title: 'Arrived at pickup',
    statuses: ['interminal'],
    stamp: 'terminal_in',
    driverStep: true,
  },
  {
    key: 'transit',
    title: 'Container picked up · in transit',
    statuses: ['intransit'],
    stamp: 'terminal_out',
    driverStep: true,
  },
  {
    key: 'delivery',
    title: 'Arrived at delivery',
    statuses: ['warehouse'],
    stamp: 'warehouse_in',
    driverStep: true,
  },
  {
    key: 'delivered',
    title: 'Delivered & POD',
    statuses: ['complete', 'completed'],
    stamp: 'job_completed',
    driverStep: true,
  },
];

/** How many ladder steps a status has completed (index of its step). */
const PROGRESS: Record<string, number> = {
  pending: 0,
  available: 0,
  assigned: 1,
  reassigned: 1,
  schedule: 1,
  started: 2,
  interminal: 3,
  intransit: 4,
  warehouse: 5,
  fumigation: 5,
  outterminal: 5,
  return_terminal: 5,
  complete: 6,
  completed: 6,
  client_paying: 6,
  client_paid: 6,
};

const LADDER_STATUSES = new Set(LADDER.flatMap((step) => step.statuses));

function progressOf(status: string): number | undefined {
  const key = normalizeStatus(status);
  return PROGRESS[key] ?? PROGRESS[key.replace(/_/g, '')];
}

function buildTimeline({
  events,
  stopEntries,
  detention,
  createdAt,
  currentStatus,
  driverName,
  milestones,
  t,
}: {
  events: JobEvent[];
  stopEntries: Entry[];
  detention: Entry[];
  createdAt: string | null;
  currentStatus: string | null;
  driverName: string | null;
  milestones: JobTimelineMilestones | null | undefined;
  t: Translate;
}): { entries: Entry[]; state: TimelineState } {
  // Latest event per ladder step (status events), and everything else as extra rows.
  const stepEvent = new Map<string, JobEvent>();
  const extras: Entry[] = [];
  let createdEvent: JobEvent | undefined;
  for (const event of events) {
    const to = normalizeStatus(event.toStatus);
    if (event.type === 'created') {
      createdEvent ??= event;
      continue;
    }
    if (
      (event.type === 'status_changed' || event.type === 'updated') &&
      LADDER_STATUSES.has(to)
    ) {
      const step = LADDER.find((s) => s.statuses.includes(to))!;
      stepEvent.set(step.key, event);
      continue;
    }
    const entry = jobEntry(event, t);
    if (entry) extras.push(entry);
  }

  // How far the job got: its current status, or the furthest recorded step (cancelled jobs).
  const status = normalizeStatus(currentStatus);
  let reached = progressOf(status) ?? 0;
  LADDER.forEach((step, index) => {
    if (stepEvent.has(step.key) || (step.stamp && milestones?.[step.stamp])) {
      reached = Math.max(reached, index);
    }
  });
  const stopped = PROBLEM_STATUSES.has(status);

  const ladder: (Entry & { order: number })[] = [];
  LADDER.forEach((step, index) => {
    const done = index <= reached;
    if (!done && stopped) return; // a cancelled job has no upcoming steps
    const current = !done && index === reached + 1;
    const event = step.key === 'booked' ? createdEvent : stepEvent.get(step.key);
    const at =
      event?.at ??
      (step.stamp ? milestones?.[step.stamp] : null) ??
      (step.key === 'booked' ? createdAt : null) ??
      null;
    const who = event?.actor?.name ?? (step.driverStep && done ? driverName : null);
    ladder.push({
      id: `step-${step.key}`,
      at: done ? at : null,
      tone: done ? 'milestone' : current ? 'current' : 'upcoming',
      title: t(step.title),
      subtitle: done
        ? who
        : current
          ? t('In progress')
          : step.key === 'delivered'
            ? t('Signature + photos')
            : null,
      source: null,
      order: index,
    });
  });

  // Order: ladder order, with timed extras (GPS, documents, detention...) slotted in by time.
  // A step without a time sorts right after the step before it.
  const keyed: { entry: Entry; sortKey: string; tie: number }[] = [];
  let carry = '';
  for (const step of ladder) {
    if (step.tone === 'upcoming' || step.tone === 'current') {
      keyed.push({ entry: step, sortKey: `\uffff${step.order}`, tie: 0 });
      continue;
    }
    if (step.at && step.at > carry) carry = step.at;
    keyed.push({ entry: step, sortKey: step.at ?? carry, tie: step.order });
  }
  for (const entry of [...extras, ...stopEntries, ...detention]) {
    keyed.push({ entry, sortKey: entry.at ?? '', tie: 100 });
  }
  const entries = keyed
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey) || a.tie - b.tie)
    .map(({ entry }) => entry);
  const state: TimelineState = stopped
    ? 'cancelled'
    : reached >= LADDER.length - 1
      ? 'completed'
      : 'in_progress';
  return { entries, state };
}

const STATE_PILL: Record<TimelineState, { label: string; className: string }> = {
  in_progress: { label: 'In progress', className: 'bg-[#f97316]/15 text-[#f97316]' },
  completed: { label: 'Completed', className: 'bg-[#22c55e]/15 text-[#22c55e]' },
  cancelled: { label: 'Cancelled', className: 'bg-[#ef4444]/15 text-[#ef4444]' },
};

/** "OCT 13 · 10:01" (24-hour clock, date + full HH:mm). */
function stamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const month = new Intl.DateTimeFormat('en-US', { month: 'short' }).format(d);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${month} ${d.getDate()} · ${hh}:${mm}`.toUpperCase();
}

export function TrackingTimeline({
  jobId,
  jobNumber,
  containerNumber,
  stopEvents,
  currentStatus,
  detention,
  createdAt = null,
  /** Kept for callers; the timeline no longer guesses times from it. */
  updatedAt: _updatedAt = null,
  loadJobEvents = true,
  driverName = null,
  milestones = null,
}: {
  jobId: string;
  jobNumber: string;
  containerNumber: string | null;
  stopEvents: TrackingEvent[];
  currentStatus: string | null;
  detention?: TrackingDetention;
  createdAt?: string | null;
  updatedAt?: string | null;
  driverName?: string | null;
  milestones?: JobTimelineMilestones | null;
  /** Website: false for visitors who may not read the job's events (GET /jobs/:id/events). */
  loadJobEvents?: boolean;
}) {
  const { t } = useI18n();
  const jobEvents = useJobEventsQuery(loadJobEvents ? jobId : null);

  const { entries, state } = useMemo(
    () =>
      buildTimeline({
        events: jobEvents.data ?? [],
        stopEntries: stopEvents.map((e) => geofenceEntry(e, t)),
        detention: detentionEntries(detention, t),
        createdAt,
        currentStatus,
        driverName,
        milestones,
        t,
      }),
    [
      jobEvents.data,
      stopEvents,
      detention,
      createdAt,
      currentStatus,
      driverName,
      milestones,
      t,
    ],
  );

  const subtitle = [jobNumber, containerNumber].filter(Boolean).join(' · ');

  return (
    <div>
      <div className="mb-5 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold text-[var(--foreground)]">
            {t('Timeline')}
          </h2>
          {!jobEvents.isLoading ? (
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase ${STATE_PILL[state].className}`}
            >
              {t(STATE_PILL[state].label)}
            </span>
          ) : null}
        </div>
        {subtitle ? (
          <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">{subtitle}</p>
        ) : null}
      </div>

      {jobEvents.isLoading ? (
        <p className="text-sm text-[var(--muted-foreground)]">
          {t('Loading timeline...')}
        </p>
      ) : jobEvents.isError ? (
        <p role="alert" className="text-sm text-[var(--danger)]">
          {t('Could not load timeline.')}
        </p>
      ) : entries.length === 0 ? (
        <p className="text-sm text-[var(--muted-foreground)]">{t('No events yet.')}</p>
      ) : (
        <ol>
          {entries.map((entry, index) => {
            const last = index === entries.length - 1;
            const upcoming = entry.tone === 'upcoming';
            return (
              <li key={entry.id} className="relative flex gap-4 pb-6 last:pb-0">
                {!last ? (
                  <span
                    aria-hidden
                    className={`absolute top-6 bottom-0 left-[11px] w-0.5 ${LINE[entry.tone]}`}
                  />
                ) : null}
                <span
                  aria-hidden
                  className={`relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${DOT[entry.tone]}`}
                >
                  {entry.tone === 'current' ? (
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#f97316]" />
                  ) : null}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-base leading-snug font-semibold ${
                      entry.tone === 'current'
                        ? 'text-[#f97316]'
                        : upcoming
                          ? 'text-[var(--muted-foreground)]'
                          : 'text-[var(--foreground)]'
                    }`}
                  >
                    {entry.title}
                  </p>
                  {entry.subtitle ? (
                    <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
                      {entry.subtitle}
                    </p>
                  ) : null}
                  {entry.at ? (
                    <p className="mt-1 font-mono text-xs tracking-wider text-[var(--muted-foreground)] uppercase">
                      <time dateTime={entry.at}>{stamp(entry.at)}</time>
                      {entry.source ? ` · ${entry.source}` : ''}
                    </p>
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
