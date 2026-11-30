'use client';

import { T, useI18n } from '@/dashboard/i18n';
import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { TerminalLive } from '../api/terminal-live.api';
import { GLASS } from '../components/terminal-live-panels';
import type { YardContainer, YardTruck } from './apm-yard-scene';
import {
  mountTerminalYard,
  type TerminalYardHandle,
  type TerminalYardModel,
  type YardPick,
} from './terminal-yard-scene';

const TRUCK_COLOR = {
  in_terminal: 0x22c55e,
  inbound: 0xf97316,
  departed: 0x94a3b8,
} as const;

/**
 * 3D yard of any terminal, generated from its own data: aerial imagery, its geofence, your
 * containers (pinned, coloured by status), your trucks at their GPS position and vessels at berth.
 */
export default function TerminalYard({
  live,
  containers,
  trucks,
  focusContainer = null,
  onSelectTruck,
  onPicked,
}: {
  live: TerminalLive | undefined;
  containers: YardContainer[] | undefined;
  trucks: YardTruck[] | undefined;
  focusContainer?: { jobId: string } | null;
  onSelectTruck?: (jobId: string | null) => void;
  /** Something was selected in the yard (e.g. to make room for its card). */
  onPicked?: () => void;
}) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const handleRef = useRef<TerminalYardHandle | null>(null);
  const [pick, setPick] = useState<YardPick>(null);
  const onSelectRef = useRef(onSelectTruck);
  const onPickedRef = useRef(onPicked);
  useEffect(() => {
    onSelectRef.current = onSelectTruck;
    onPickedRef.current = onPicked;
  }, [onSelectTruck, onPicked]);
  const pendingFocusRef = useRef<string | null>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const handle = mountTerminalYard(root, (p) => {
      setPick(p);
      if (p) onPickedRef.current?.();
      onSelectRef.current?.(p?.kind === 'truck' ? p.jobId : null);
    });
    handleRef.current = handle;
    return () => {
      handle.destroy();
      handleRef.current = null;
    };
  }, []);

  const model = useMemo<TerminalYardModel | null>(() => {
    if (!live || live.terminal.lat === null || live.terminal.lng === null) return null;
    const byJob = new Map(live.trucks.map((tr) => [tr.jobId, tr]));
    return {
      center: { lat: live.terminal.lat, lng: live.terminal.lng },
      fence: live.geofence,
      containers: (containers ?? []).map((c) => ({
        jobId: c.jobId,
        containerNumber: c.containerNumber,
        color: c.color,
      })),
      trucks: (trucks ?? []).map((tr) => {
        const lt = byJob.get(tr.jobId);
        return {
          jobId: tr.jobId,
          label: tr.label,
          color: TRUCK_COLOR[tr.stage],
          stage: tr.stage,
          position: lt?.position
            ? {
                lat: lt.position.lat,
                lng: lt.position.lng,
                heading: lt.position.heading,
              }
            : null,
        };
      }),
      vessels: live.vessels
        .filter((v) => v.atTerminal && v.lat !== null && v.lng !== null)
        .map((v) => ({
          id: v.id,
          name: v.name,
          lat: v.lat!,
          lng: v.lng!,
          heading: v.heading,
        })),
    };
  }, [live, containers, trucks]);

  useEffect(() => {
    const h = handleRef.current;
    if (!h || !model) return;
    h.setModel(model);
    const pending = pendingFocusRef.current;
    if (pending && h.focus(pending)) pendingFocusRef.current = null;
  }, [model]);

  useEffect(() => {
    if (!focusContainer) return;
    const found = handleRef.current?.focus(focusContainer.jobId);
    pendingFocusRef.current = found ? null : focusContainer.jobId;
  }, [focusContainer]);

  const rows: Array<[string, string]> | null = pick
    ? pick.kind === 'container'
      ? (containers?.find((c) => c.jobId === pick.jobId)?.rows ?? null)
      : (trucks?.find((tr) => tr.jobId === pick.jobId)?.rows ?? null)
    : null;
  const title =
    pick?.kind === 'container'
      ? containers?.find((c) => c.jobId === pick.jobId)?.containerNumber
      : trucks?.find((tr) => tr.jobId === pick?.jobId)?.label;

  const btn =
    'w-full rounded-lg px-2 py-1.5 text-[11px] font-semibold text-[#eef2f6] hover:bg-white/10';

  return (
    <div className="absolute inset-0">
      <div ref={ref} className="absolute inset-0 cursor-grab active:cursor-grabbing" />

      {live && (live.terminal.lat === null || live.terminal.lng === null) ? (
        <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-white/70">
          <T>
            {
              'This terminal has no location yet: add its latitude and longitude to build its yard.'
            }
          </T>
        </p>
      ) : null}

      <nav
        aria-label={t('Camera views')}
        className={`${GLASS} absolute top-[112px] left-3 z-10 flex w-14 flex-col gap-0.5 p-1`}
      >
        <button
          type="button"
          className={btn}
          onClick={() => handleRef.current?.view('top')}
        >
          {t('Top')}
        </button>
        <button
          type="button"
          className={btn}
          onClick={() => handleRef.current?.view('3d')}
        >
          3D
        </button>
        <hr className="my-0.5 border-white/10" />
        <button
          type="button"
          className={btn}
          aria-label={t('Zoom in')}
          onClick={() => handleRef.current?.zoom(0.7)}
        >
          +
        </button>
        <button
          type="button"
          className={btn}
          aria-label={t('Zoom out')}
          onClick={() => handleRef.current?.zoom(1.43)}
        >
          −
        </button>
      </nav>

      {pick && rows ? (
        <aside
          aria-label={t('Selection')}
          className={`${GLASS} absolute top-14 right-3 z-20 w-[300px] p-4`}
        >
          <div className="mb-2 flex items-start justify-between gap-2">
            <h3 className="font-mono text-sm font-bold">{title}</h3>
            <button
              type="button"
              aria-label={t('Close')}
              onClick={() => {
                setPick(null);
                handleRef.current?.select(null);
                onSelectRef.current?.(null);
              }}
              className="text-[#9aa6b2] hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <dl className="divide-y divide-white/5 text-xs">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 py-1.5">
                <dt className="text-[#9aa6b2]">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </aside>
      ) : null}

      <p className="pointer-events-none absolute right-3 bottom-[262px] z-10 rounded bg-black/40 px-1.5 py-0.5 text-[9px] text-white/70">
        Imagery: USGS
      </p>
    </div>
  );
}
