'use client';

import { T, useI18n } from '@/dashboard/i18n';
import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowLeft, Info, Loader2, Navigation, RefreshCw } from 'lucide-react';
import { Button } from'@/dashboard/components/ui/button';
import { getErrorMessage } from'@/dashboard/lib/api/error-utils';
import { useTerminalQuery } from '../api/terminal.queries';
import {
  useTerminalLiveQuery,
  type LiveContainer,
  type LiveTruck,
} from '../api/terminal-live.api';
import {
  GLASS,
  LiveBadge,
  LiveKpis,
  LiveTables,
  TruckTracker,
  hhmm,
  legLabel,
} from '../components/terminal-live-panels';
import type { YardContainer, YardTruck } from '../yard/apm-yard-scene';
import { YardSearch, normalizeContainer } from '../components/yard-search';
import { useVesselLiveSocket } from'@/dashboard/features/vessel-tracking/api/vessel-live.socket';
import {
  TerminalDetailsPanel,
  useTerminalClock,
} from '../components/terminal-details-panel';

/** Yard colours for your containers (also used by the legend). */
const YARD_STATUS = {
  late: {
    color: 0xef4444,
    css: '#ef4444',
    label: 'Past last free day',
    st: 2,
    pill: 'b',
  },
  soon: {
    color: 0xf59e0b,
    css: '#f59e0b',
    label: 'Last free day soon',
    st: 1,
    pill: 'w',
  },
  truck: {
    color: 0x0ea5e9,
    css: '#0ea5e9',
    label: 'Truck at terminal',
    st: 0,
    pill: '',
  },
  waiting: {
    color: 0x22c55e,
    css: '#22c55e',
    label: 'Waiting for pick-up',
    st: 0,
    pill: '',
  },
} as const;
type YardStatusKey = keyof typeof YARD_STATUS;

function yardStatusOf(c: LiveContainer): YardStatusKey {
  if (c.freeDaysLeft !== null && c.freeDaysLeft < 0) return 'late';
  if (c.freeDaysLeft !== null && c.freeDaysLeft <= 1) return 'soon';
  if (c.stage === 'in_terminal') return 'truck';
  return 'waiting';
}

/** One of your containers as the 3D yard stacks it. */
function toYardContainer(c: LiveContainer, t: (s: string) => string): YardContainer {
  const status = YARD_STATUS[yardStatusOf(c)];
  return {
    jobId: c.jobId,
    containerNumber: c.containerNumber,
    color: status.color,
    st: status.st,
    pill: [t(status.label), status.pill],
    sub: `${c.jobNumber} · ${t(legLabel(c.leg))}`,
    rows: [
      [t('Job'), c.jobNumber],
      [t('Status'), t(status.label)],
      [
        t('Last free day'),
        c.lastFreeDay
          ? `${c.lastFreeDay}${
              c.freeDaysLeft !== null
                ? c.freeDaysLeft < 0
                  ? ` (${-c.freeDaysLeft} d late)`
                  : ` (${c.freeDaysLeft} d left)`
                : ''
            }`
          : '–',
      ],
      [t('Appointment'), c.appointment ?? '–'],
      [t('Driver'), c.driverName ?? '—'],
      [t('Job status'), c.statusPlace.toUpperCase()],
      [t('Yard spot'), t('Approximate (terminal slot not shared)')],
    ],
  };
}

const loading = () => (
  <div
    role="status"
    className="flex h-full items-center justify-center gap-2 text-sm text-white/70"
  >
    <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Loading…
  </div>
);

/**
 * For now every terminal shows the APM yard design with its demo simulation (trucks, stacks,
 * cranes, KPIs, tracker and tables are simulated). Set to false to show live Draygo data on each
 * terminal's own yard again (real trucks, your containers, appointments, vessels).
 */
const YARD_DEMO_MODE: boolean = true;

/** 3D yards (Three.js) load only in the browser. */
const ApmYard = dynamic(() => import('../yard/apm-yard'), { ssr: false, loading });
const TerminalYard = dynamic(() => import('../yard/terminal-yard'), {
  ssr: false,
  loading,
});

/**
 * Terminals with a hand-built 3D model; every other terminal gets a 3D yard generated from its
 * own location, geofence and aerial imagery.
 */
const YARDS: Array<{ key: 'apm'; match: RegExp }> = [
  { key: 'apm', match: /\bapm\b|apm terminal/i },
];

/** A live truck as the 3D yard draws it (tag, detail panel rows). */
function toYardTruck(tr: LiveTruck, t: (s: string) => string): YardTruck {
  return {
    jobId: tr.jobId,
    label: tr.driverName ?? tr.jobNumber,
    job: t(legLabel(tr.leg)),
    container: tr.containerNumber,
    driver: tr.driverName,
    stage: tr.stage,
    loaded: tr.leg === 'pickup' ? tr.stage !== 'inbound' : true,
    rows: [
      [t('Driver'), tr.driverName ?? '—'],
      [t('Job'), tr.jobNumber],
      [t('Transaction'), t(legLabel(tr.leg))],
      [t('Container'), tr.containerNumber ?? '—'],
      [
        t('Stage'),
        tr.stage === 'in_terminal'
          ? t('In terminal')
          : tr.stage === 'inbound'
            ? t('Inbound')
            : t('Gate out'),
      ],
      [t('Gate in'), hhmm(tr.arrivedAt)],
      [t('In terminal'), tr.minutesInside != null ? `${tr.minutesInside} min` : '–'],
      [t('Appointment'), tr.appointment?.window ?? '–'],
      [t('Destination'), tr.destination ?? '–'],
      [t('Last GPS'), tr.position ? hhmm(tr.position.recordedAt) : t('No signal')],
    ],
  };
}

/**
 * Terminal tracking with live Draygo data (refreshed every 15 s): your trucks heading to,
 * inside and just out of the terminal, gate KPIs, appointments, containers due and vessels at
 * berth. APM terminals show it on the 3D yard; others on a satellite map with the geofence.
 */
export function TerminalTrackingView({ terminalId }: { terminalId: string }) {
  const { t } = useI18n();
  // Left-column element the demo yard puts its panels into (stats, truck timeline, tables).
  const [sidePanel, setSidePanel] = useState<HTMLDivElement | null>(null);
  const query = useTerminalQuery(terminalId);
  const liveQuery = useTerminalLiveQuery(terminalId);
  const live = liveQuery.data;
  const vesselIds = useMemo(
    () => (live?.vessels ?? []).map((v) => v.id),
    [live?.vessels],
  );
  // Vessels at the berths move in real time (AIS over Socket.IO).
  useVesselLiveSocket(vesselIds);
  const terminal = query.data?.data;
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const onSelectTruck = useCallback((id: string | null) => setSelectedJobId(id), []);
  // ?container=MSCU1234567 opens the yard on that container (shared links, job pages).
  const searchParams = useSearchParams();
  const containerParam = searchParams.get('container');
  // The details sit in the left column, open by default.
  const [showDetails, setShowDetails] = useState<boolean>(true);
  const [focusContainer, setFocusContainer] = useState<{ jobId: string } | null>(null);
  const onLocate = useCallback((jobId: string) => {
    setShowDetails(false);
    setFocusContainer({ jobId });
  }, []);
  const paramJobId = useMemo(() => {
    if (!containerParam || !live) return null;
    const wanted = normalizeContainer(containerParam);
    return (
      live.containers.find(
        (c) => c.inYard && normalizeContainer(c.containerNumber) === wanted,
      )?.jobId ?? null
    );
  }, [containerParam, live]);
  // Same object while the job is the same, so a 15 s refresh does not re-fly the camera.
  const paramFocus = useMemo(
    () => (paramJobId ? { jobId: paramJobId } : null),
    [paramJobId],
  );
  const profile = live?.profile;
  const localTime = useTerminalClock(profile?.timezone);

  const yard = terminal
    ? YARDS.find((y) => y.match.test(`${terminal.name} ${terminal.code}`))
    : undefined;
  const yardTrucks = useMemo(
    () => (live ? live.trucks.map((tr) => toYardTruck(tr, t)) : undefined),
    [live, t],
  );
  const yardContainers = useMemo(
    () =>
      live
        ? live.containers.filter((c) => c.inYard).map((c) => toYardContainer(c, t))
        : undefined,
    [live, t],
  );
  const yardCounts = useMemo(() => {
    const n: Record<YardStatusKey, number> = { late: 0, soon: 0, truck: 0, waiting: 0 };
    for (const c of live?.containers ?? []) if (c.inYard) n[yardStatusOf(c)]++;
    return n;
  }, [live]);
  const trackedTruck =
    live?.trucks.find((tr) => tr.jobId === selectedJobId) ??
    live?.trucks.find((tr) => tr.stage === 'in_terminal') ??
    live?.trucks.find((tr) => tr.stage === 'inbound') ??
    live?.trucks[0] ??
    null;
  const place = [terminal?.location?.city, terminal?.location?.state]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="terminal-root flex flex-col gap-4 bg-[var(--background)] lg:h-[calc(100vh-120px)] lg:flex-row">
      {/* Left: the terminal and all its info. Right: the yard map. */}
      <div className="space-y-3 overflow-y-auto pr-1 lg:w-[420px] lg:shrink-0">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          {/* A full page load: the website reads ?q= on load, so this returns to the list. */}
          <a
            href="/track/terminal/"
            className="mb-2 inline-flex items-center gap-1 text-sm text-[var(--muted-foreground)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden /> <T>{'Back to terminals'}</T>
          </a>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[var(--foreground)]">
            <Navigation className="h-5 w-5 shrink-0" aria-hidden />
            <span className="truncate">
              {terminal?.name ?? (query.isLoading ? t('Loading...') : t('Terminal'))}
            </span>
          </h1>
          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-[var(--muted-foreground)]">
            {terminal ? (
              <span
                className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-white uppercase"
                style={{ backgroundColor: terminal.status ? '#16a34a' : '#64748b' }}
              >
                {terminal.status ? t('Active') : t('Inactive')}
              </span>
            ) : null}
            <span>
              {[terminal?.code, profile?.port?.name, profile?.operator, place]
                .filter(Boolean)
                .join(' · ')}
            </span>
            {localTime ? (
              <span className="rounded-md bg-[var(--muted)] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums">
                {t('Local time')} {localTime}
              </span>
            ) : null}
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {YARD_DEMO_MODE ? null : (
            <YardSearch
              live={live}
              onLocate={onLocate}
              initialQuery={containerParam ?? ''}
            />
          )}
          <Button
            size="sm"
            variant={showDetails ? 'primary' : 'secondary'}
            onClick={() => setShowDetails((v) => !v)}
            aria-pressed={showDetails}
          >
            <Info className="mr-1 h-4 w-4" aria-hidden />
            <T>{'Terminal details'}</T>
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => void liveQuery.refetch()}
          >
            <RefreshCw
              className={`mr-1 h-4 w-4 ${liveQuery.isFetching ? 'animate-spin' : ''}`}
              aria-hidden
            />
            <T>{'Refresh'}</T>
          </Button>
        </div>
      </div>

      {/* No data at all: say why. With data, a failed refresh only flags the live badge. */}
      {liveQuery.isError && !live && !YARD_DEMO_MODE ? (
        <p
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {getErrorMessage(liveQuery.error)}
        </p>
      ) : null}

      <div className="flex flex-col gap-3">
        {/* Details and live numbers, in the left column. */}
        {YARD_DEMO_MODE ? (
          <div className="flex flex-col gap-3">
            {showDetails ? (
              <TerminalDetailsPanel
                live={live}
                terminalId={terminalId}
                onClose={() => setShowDetails(false)}
              />
            ) : null}
            {/* The yard's stats, truck visit timeline and tables (moved here from the map). */}
            <div ref={setSidePanel} className="apm-yard apm-yard-side" />
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <LiveKpis live={live} />

            {terminal ? (
              <div
                className={`${GLASS} flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5 text-[11px]`}
              >
                <span className="font-semibold text-[#9aa6b2] uppercase">
                  {t('Your containers in yard')} ({yardContainers?.length ?? 0})
                </span>
                {(Object.keys(YARD_STATUS) as YardStatusKey[]).map((k) => (
                  <span key={k} className="inline-flex items-center gap-1.5">
                    <i
                      aria-hidden
                      className="inline-block h-2.5 w-2.5 rounded-sm"
                      style={{ backgroundColor: YARD_STATUS[k].css }}
                    />
                    {t(YARD_STATUS[k].label)}{' '}
                    <b className="tabular-nums">{yardCounts[k]}</b>
                  </span>
                ))}
              </div>
            ) : null}
            <LiveBadge
              live={live}
              isFetching={liveQuery.isFetching}
              isError={liveQuery.isError}
            />
            {showDetails ? (
              <TerminalDetailsPanel
                live={live}
                terminalId={terminalId}
                onClose={() => setShowDetails(false)}
              />
            ) : null}
            <TruckTracker truck={trackedTruck} />
            <LiveTables
              live={live}
              selectedJobId={selectedJobId}
              onSelectTruck={onSelectTruck}
            />
          </div>
        )}
      </div>
      </div>

      {/* Right: the yard map. */}
      <section
          aria-label={t('Terminal yard map')}
          className="relative h-[60vh] min-h-[420px] overflow-hidden rounded-xl border border-[var(--border)] bg-[#0b1118] lg:h-auto lg:min-w-0 lg:flex-1"
        >
          {YARD_DEMO_MODE ? (
            sidePanel ? (
              <ApmYard panelRoot={sidePanel} />
            ) : (
              loading()
            )
          ) : terminal ? (
            yard ? (
              <ApmYard
                live
                trucks={yardTrucks}
                containers={yardContainers}
                selectedJobId={selectedJobId}
                focusContainer={focusContainer ?? paramFocus}
                onSelectTruck={onSelectTruck}
              />
            ) : (
              <TerminalYard
                live={live}
                containers={yardContainers}
                trucks={yardTrucks}
                focusContainer={focusContainer ?? paramFocus}
                onSelectTruck={onSelectTruck}
                onPicked={() => setShowDetails(false)}
              />
            )
          ) : (
            loading()
          )}
        </section>
    </div>
  );
}
