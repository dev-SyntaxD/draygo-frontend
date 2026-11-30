'use client';

import { T, useI18n } from '@/dashboard/i18n';
import { useState } from 'react';
import Link from 'next/link';
import { DASHBOARD_BASE_URL } from '@/lib/site';
import type { LiveTruck, TerminalLive, TruckStage } from '../api/terminal-live.api';

/** Dark glass card, same look as the yard design's panels. */
export const GLASS =
  'rounded-xl border border-white/10 bg-[rgba(14,18,24,0.74)] text-[#eef2f6] shadow-[0_10px_30px_rgba(0,0,0,0.28)] backdrop-blur-md';

export const hhmm = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
    : '–';

const STAGE_STYLE: Record<TruckStage, { label: string; cls: string }> = {
  in_terminal: { label: 'In terminal', cls: 'bg-emerald-500/20 text-emerald-300' },
  inbound: { label: 'Inbound', cls: 'bg-orange-500/20 text-orange-300' },
  departed: { label: 'Gate out', cls: 'bg-slate-500/25 text-slate-300' },
};

export function StagePill({ stage }: { stage: TruckStage }) {
  const { t } = useI18n();
  const s = STAGE_STYLE[stage];
  return (
    <span
      className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase ${s.cls}`}
    >
      {t(s.label)}
    </span>
  );
}

export const legLabel = (leg: LiveTruck['leg']) =>
  leg === 'pickup' ? 'Import pick-up' : 'Empty return';

/** KPI cards over the map (your fleet at this terminal). */
export function LiveKpis({ live }: { live: TerminalLive | undefined }) {
  const { t } = useI18n();
  const k = live?.kpis;
  const cards: Array<{ label: string; value: string; unit?: string; sub: string }> = [
    {
      label: 'Gate moves · 24 h',
      value: k ? String(k.gateMoves24h) : '–',
      sub: k ? t('{in} in · {out} out', { in: k.gateIn24h, out: k.gateOut24h }) : '',
    },
    {
      label: 'Avg truck turn time',
      value: k?.avgTurnMinutes != null ? String(k.avgTurnMinutes) : '–',
      unit: 'min',
      sub: k ? t('{n} trucks in terminal', { n: k.trucksInside }) : '',
    },
    {
      label: 'Trucks inbound',
      value: k ? String(k.trucksInbound) : '–',
      sub: k ? t('{n} appointments today', { n: k.appointmentsToday }) : '',
    },
    {
      label: 'Vessels at berth',
      value: k ? String(k.vesselsAtBerth) : '–',
      sub: k ? t('{n} containers due', { n: live?.containers.length ?? 0 }) : '',
    },
  ];
  return (
    <div className="grid grid-cols-2 gap-2">
      {cards.map((c) => (
        <div key={c.label} className={`${GLASS} min-w-0 px-3.5 py-2.5`}>
          <p className="text-[10px] font-semibold tracking-wider text-[#9aa6b2] uppercase">
            {t(c.label)}
          </p>
          <p className="mt-0.5 text-2xl font-bold tabular-nums">
            {c.value}
            {c.unit ? (
              <em className="ml-1 text-xs font-normal text-[#9aa6b2] not-italic">
                {c.unit}
              </em>
            ) : null}
          </p>
          <p className="text-[11px] text-emerald-300">{c.sub}</p>
        </div>
      ))}
    </div>
  );
}

/** "LIVE · updated 10:17:05" over the map. */
export function LiveBadge({
  live,
  isFetching,
  isError,
}: {
  live: TerminalLive | undefined;
  isFetching: boolean;
  isError: boolean;
}) {
  const { t } = useI18n();
  return (
    <div
      className={`${GLASS} flex w-fit items-center gap-2 px-3 py-1 text-[11px] font-semibold tracking-wider uppercase`}
      role="status"
    >
      <span
        aria-hidden
        className={`h-2 w-2 rounded-full ${
          isError
            ? live
              ? 'bg-amber-400'
              : 'bg-red-400'
            : 'animate-pulse bg-emerald-400'
        }`}
      />
      {isError && !live ? (
        <span className="text-red-300">
          <T>{'Live data unavailable'}</T>
        </span>
      ) : (
        <span>
          <T>{'Live · Draygo data'}</T>
          {live ? (
            <span className="ml-1.5 text-[#9aa6b2]">
              {t('updated {time}', {
                time: new Date(live.generatedAt).toLocaleTimeString('en-US', {
                  hour12: false,
                }),
              })}
              {isFetching ? '…' : ''}
              {isError ? ` · ${t('reconnecting')}` : ''}
            </span>
          ) : null}
        </span>
      )}
    </div>
  );
}

/** Truck visit tracker for the selected (or most recent) truck: appointment → gate in → yard → gate out. */
export function TruckTracker({ truck }: { truck: LiveTruck | null }) {
  const { t } = useI18n();
  const steps: Array<{ label: string; at: string; done: boolean; current: boolean }> =
    truck
      ? [
          {
            label: 'Appointment',
            at: truck.appointment?.window ?? '–',
            done: true,
            current: false,
          },
          {
            label: 'Gate in',
            at: hhmm(
              truck.arrivedAt ?? (truck.stage === 'in_terminal' ? truck.since : null),
            ),
            done: truck.stage !== 'inbound',
            current: truck.stage === 'inbound',
          },
          {
            label: 'In yard',
            at: truck.minutesInside != null ? `${truck.minutesInside} min` : '–',
            done: truck.stage === 'departed',
            current: truck.stage === 'in_terminal',
          },
          {
            label: 'Gate out',
            at: hhmm(truck.departedAt),
            done: truck.stage === 'departed',
            current: false,
          },
        ]
      : [];
  const doneCount = steps.filter((s) => s.done).length;
  return (
    <section
      aria-label={t('Truck Visit Tracker')}
      className={`${GLASS} p-4`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold">
          <T>{'Truck Visit Tracker'}</T>
        </h2>
        <span className="max-w-[60%] truncate rounded-md bg-[#FF6A1A]/20 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#ff9a5c] uppercase">
          {truck
            ? `${truck.driverName ?? truck.jobNumber} · ${t(legLabel(truck.leg))}`
            : t('No truck at this terminal')}
        </span>
      </div>
      {truck ? (
        <ol className="relative grid grid-cols-4 text-center">
          <span
            aria-hidden
            className="absolute top-[9px] right-[12.5%] left-[12.5%] h-0.5 bg-white/15"
          />
          <span
            aria-hidden
            className="absolute top-[9px] left-[12.5%] h-0.5 bg-[#FF6A1A]"
            style={{ width: `${(Math.max(0, doneCount - 1) / 3) * 75}%` }}
          />
          {steps.map((s) => (
            <li key={s.label} className="relative flex flex-col items-center gap-1">
              <span
                aria-hidden
                className={`z-10 flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 text-[10px] ${
                  s.done
                    ? 'border-[#FF6A1A] bg-[#FF6A1A] text-white'
                    : s.current
                      ? 'border-[#FF6A1A] bg-[#0b1118] ring-4 ring-[#FF6A1A]/25'
                      : 'border-white/25 bg-[#0b1118]'
                }`}
              >
                {s.done ? '✓' : ''}
              </span>
              <span className="text-[11px] font-semibold">{t(s.label)}</span>
              <span className="text-[10px] text-[#9aa6b2] tabular-nums">
                {s.current && s.at === '–' ? t('now') : s.at}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-xs text-[#9aa6b2]">
          <T>
            {'Trucks appear here when your drivers head to, or enter, this terminal.'}
          </T>
        </p>
      )}
    </section>
  );
}

type Tab = 'trucks' | 'containers' | 'appointments' | 'vessels';

/** Trucks / Containers / Appointments / Vessels tables (bottom right over the map). */
export function LiveTables({
  live,
  selectedJobId,
  onSelectTruck,
}: {
  live: TerminalLive | undefined;
  selectedJobId: string | null;
  onSelectTruck: (jobId: string | null) => void;
}) {
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>('trucks');
  const tabs: Array<[Tab, string, number]> = [
    ['trucks', 'Trucks', live?.trucks.length ?? 0],
    ['containers', 'Containers', live?.containers.length ?? 0],
    ['appointments', 'Appointments', live?.appointments.length ?? 0],
    ['vessels', 'Vessels', live?.vessels.length ?? 0],
  ];
  const th =
    'px-3 py-2 text-left text-[10px] font-semibold tracking-wider text-[#9aa6b2] uppercase';
  const td = 'px-3 py-2 whitespace-nowrap';
  const empty = (text: string) => (
    <p className="px-3 py-6 text-center text-xs text-[#9aa6b2]">{t(text)}</p>
  );

  return (
    <section
      aria-label={t('Live operations')}
      className={`${GLASS} flex max-h-[320px] flex-col overflow-hidden`}
    >
      <div
        role="tablist"
        className="flex flex-wrap items-center gap-1 border-b border-white/10 p-2"
      >
        {tabs.map(([id, label, n]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`rounded-lg px-3 py-1 text-xs font-semibold ${
              tab === id
                ? 'bg-[#FF6A1A] text-white'
                : 'text-[#c7d0d9] hover:bg-white/10'
            }`}
          >
            {t(label)} <span className="opacity-70">({n})</span>
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-auto text-xs">
        {tab === 'trucks' ? (
          live?.trucks.length ? (
            <table className="w-full">
              <thead>
                <tr>
                  <th className={th}>{t('Driver')}</th>
                  <th className={th}>{t('Job')}</th>
                  <th className={th}>{t('Transaction')}</th>
                  <th className={th}>{t('Container')}</th>
                  <th className={th}>{t('Stage')}</th>
                  <th className={th}>{t('Gate in')}</th>
                  <th className={th}>{t('In terminal')}</th>
                  <th className={th}>{t('GPS')}</th>
                </tr>
              </thead>
              <tbody>
                {live.trucks.map((tr) => (
                  <tr
                    key={`${tr.jobId}:${tr.leg}`}
                    onClick={() =>
                      onSelectTruck(tr.jobId === selectedJobId ? null : tr.jobId)
                    }
                    aria-selected={tr.jobId === selectedJobId}
                    className={`cursor-pointer border-t border-white/5 ${
                      tr.jobId === selectedJobId
                        ? 'bg-[#FF6A1A]/15'
                        : 'hover:bg-white/5'
                    }`}
                  >
                    <td className={`${td} font-semibold`}>{tr.driverName ?? '—'}</td>
                    <td className={td}>
                      <Link
                        href={`${DASHBOARD_BASE_URL}/dashboard/container-jobs/${tr.jobId}/tracking`}
                        onClick={(e) => e.stopPropagation()}
                        className="hover:underline"
                      >
                        {tr.jobNumber}
                      </Link>
                    </td>
                    <td className={td}>{t(legLabel(tr.leg))}</td>
                    <td className={`${td} font-mono`}>{tr.containerNumber ?? '—'}</td>
                    <td className={td}>
                      <StagePill stage={tr.stage} />
                    </td>
                    <td className={`${td} tabular-nums`}>{hhmm(tr.arrivedAt)}</td>
                    <td className={`${td} tabular-nums`}>
                      {tr.minutesInside != null ? `${tr.minutesInside} min` : '–'}
                    </td>
                    <td className={td}>
                      {tr.position ? (
                        <span className="text-emerald-300">
                          {hhmm(tr.position.recordedAt)}
                        </span>
                      ) : (
                        <span className="text-[#9aa6b2]">{t('No signal')}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            empty(
              'None of your trucks are heading to or inside this terminal right now.',
            )
          )
        ) : null}

        {tab === 'containers' ? (
          live?.containers.length ? (
            <table className="w-full">
              <thead>
                <tr>
                  <th className={th}>{t('Container')}</th>
                  <th className={th}>{t('Job')}</th>
                  <th className={th}>{t('Transaction')}</th>
                  <th className={th}>{t('Last free day')}</th>
                  <th className={th}>{t('Appointment')}</th>
                  <th className={th}>{t('Driver')}</th>
                  <th className={th}>{t('Status')}</th>
                </tr>
              </thead>
              <tbody>
                {live.containers.map((c) => (
                  <tr key={c.jobId} className="border-t border-white/5">
                    <td className={`${td} font-mono font-semibold`}>
                      {c.containerNumber}
                    </td>
                    <td className={td}>
                      <Link
                        href={`${DASHBOARD_BASE_URL}/dashboard/container-jobs/${c.jobId}`}
                        className="hover:underline"
                      >
                        {c.jobNumber}
                      </Link>
                    </td>
                    <td className={td}>{t(legLabel(c.leg))}</td>
                    <td className={td}>
                      {c.lastFreeDay ? (
                        <span
                          className={
                            c.freeDaysLeft !== null && c.freeDaysLeft < 0
                              ? 'font-semibold text-red-300'
                              : c.freeDaysLeft !== null && c.freeDaysLeft <= 1
                                ? 'font-semibold text-amber-300'
                                : ''
                          }
                        >
                          {c.lastFreeDay}
                          {c.freeDaysLeft !== null
                            ? c.freeDaysLeft < 0
                              ? ` · ${t('{n} d late', { n: -c.freeDaysLeft })}`
                              : ` · ${t('{n} d left', { n: c.freeDaysLeft })}`
                            : ''}
                        </span>
                      ) : (
                        '–'
                      )}
                    </td>
                    <td className={`${td} tabular-nums`}>{c.appointment ?? '–'}</td>
                    <td className={td}>{c.driverName ?? '—'}</td>
                    <td className={td}>
                      {c.stage ? (
                        <StagePill stage={c.stage} />
                      ) : (
                        <span className="text-[#9aa6b2] uppercase">
                          {c.statusPlace}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            empty('No open containers of yours at this terminal.')
          )
        ) : null}

        {tab === 'appointments' ? (
          live?.appointments.length ? (
            <table className="w-full">
              <thead>
                <tr>
                  <th className={th}>{t('Window')}</th>
                  <th className={th}>{t('Container')}</th>
                  <th className={th}>{t('Type')}</th>
                  <th className={th}>{t('Driver')}</th>
                  <th className={th}>{t('Confirmation')}</th>
                  <th className={th}>{t('Status')}</th>
                </tr>
              </thead>
              <tbody>
                {live.appointments.map((a) => (
                  <tr key={a.id} className="border-t border-white/5">
                    <td className={`${td} font-semibold tabular-nums`}>
                      {a.windowEnd ? `${a.windowStart}–${a.windowEnd}` : a.windowStart}
                    </td>
                    <td className={`${td} font-mono`}>{a.containerNumber}</td>
                    <td className={`${td} uppercase`}>{a.type.toLowerCase()}</td>
                    <td className={td}>{a.driverName ?? '—'}</td>
                    <td className={td}>{a.confirmationNumber ?? '–'}</td>
                    <td className={`${td} uppercase`}>{a.status.toLowerCase()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            empty('No appointments at this terminal today.')
          )
        ) : null}

        {tab === 'vessels' ? (
          live?.vessels.length ? (
            <table className="w-full">
              <thead>
                <tr>
                  <th className={th}>{t('Vessel')}</th>
                  <th className={th}>{t('Status')}</th>
                  <th className={th}>{t('Distance')}</th>
                  <th className={th}>{t('Your containers')}</th>
                  <th className={th}>{t('Destination / ETA')}</th>
                  <th className={th}>{t('Last AIS')}</th>
                </tr>
              </thead>
              <tbody>
                {live.vessels.map((v) => (
                  <tr key={v.id} className="border-t border-white/5">
                    <td className={`${td} font-semibold`}>
                      <Link
                        href={`${DASHBOARD_BASE_URL}/dashboard/vessels/${v.id}/tracking`}
                        className="hover:underline"
                      >
                        {v.name}
                      </Link>
                      {v.atTerminal ? (
                        <span className="ml-2 rounded bg-sky-500/20 px-1.5 py-0.5 text-[9px] font-bold text-sky-300 uppercase">
                          {t('At berth')}
                        </span>
                      ) : null}
                    </td>
                    <td className={td}>
                      {v.navStatusLabel ? t(v.navStatusLabel) : '–'}
                    </td>
                    <td className={`${td} tabular-nums`}>
                      {v.distanceKm !== null ? `${v.distanceKm} km` : '–'}
                    </td>
                    <td className={`${td} tabular-nums`}>{v.ourContainers || '–'}</td>
                    <td className={td}>
                      {[
                        v.destination,
                        v.eta ? new Date(v.eta).toLocaleDateString() : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || '–'}
                    </td>
                    <td className={`${td} tabular-nums`}>{hhmm(v.lastPositionAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            empty('No vessels at this terminal right now.')
          )
        ) : null}
      </div>
    </section>
  );
}
