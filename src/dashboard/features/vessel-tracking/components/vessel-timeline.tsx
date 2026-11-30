'use client';

import { T, useI18n } from '@/dashboard/i18n';
import type { VesselDetail, VesselTimelineEvent } from '../api/vessel-tracking.api';

const STAMP_DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

/** "NOV 23 · 14:06" like the job timeline. */
export function stamp(iso: string): string {
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${STAMP_DAY.format(d)} · ${hh}:${mm}`.toUpperCase();
}

export function ago(
  iso: string | null,
  t: (s: string, v?: Record<string, string | number>) => string,
) {
  if (!iso) return t('No position yet');
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (min < 1) return t('just now');
  if (min < 60) return t('{n} min ago', { n: min });
  const h = Math.round(min / 60);
  return h < 48
    ? t('{n} h ago', { n: h })
    : t('{n} days ago', { n: Math.round(h / 24) });
}

const EVENT_STYLE: Record<string, { dot: string; title: string }> = {
  first_seen: { dot: 'bg-[#94a3b8] border-[#94a3b8]', title: 'Tracking started' },
  underway: { dot: 'bg-[#22c55e] border-[#22c55e]', title: 'Underway' },
  anchored: { dot: 'bg-[#facc15] border-[#facc15]', title: 'At anchor' },
  moored: { dot: 'bg-[#0ea5e9] border-[#0ea5e9]', title: 'Moored at berth' },
  aground: { dot: 'bg-[#ef4444] border-[#ef4444]', title: 'Aground' },
  stopped: { dot: 'bg-[#facc15] border-[#facc15]', title: 'Stopped' },
  destination: { dot: 'bg-[#a855f7] border-[#a855f7]', title: 'Destination set' },
  approaching: {
    dot: 'bg-[#f97316] border-[#f97316]',
    title: 'Within 25 mi of terminal',
  },
  eta: { dot: 'bg-[#a855f7] border-[#a855f7]', title: 'ETA updated' },
};

function eventDetail(event: VesselTimelineEvent): string | null {
  if (event.type === 'eta' && event.detail) return stamp(event.detail);
  return event.detail;
}

export function VesselTimeline({ vessel }: { vessel: VesselDetail }) {
  const { t } = useI18n();
  const items = vessel.events;
  const moving = vessel.navStatus === 0 || vessel.navStatus === 8;
  return (
    <div>
      {items.length === 0 ? (
        <p className="text-sm text-[var(--muted-foreground)]">
          <T>{'No voyage events yet. They appear as the vessel reports over AIS.'}</T>
        </p>
      ) : (
        <ol>
          {items.map((event, index) => {
            const style = EVENT_STYLE[event.type] ?? EVENT_STYLE.first_seen!;
            const last = index === items.length - 1;
            const detail = eventDetail(event);
            return (
              <li key={event.id} className="relative flex gap-4 pb-5">
                <span
                  aria-hidden
                  className="absolute top-6 bottom-0 left-[11px] w-0.5 bg-[var(--border)]"
                />
                <span
                  aria-hidden
                  className={`relative z-10 mt-0.5 h-6 w-6 shrink-0 rounded-full border-2 ${style.dot} ${
                    last ? 'ring-4 ring-[#22c55e]/20' : ''
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    {t(style.title)}
                  </p>
                  {detail ? (
                    <p className="text-sm text-[var(--muted-foreground)]">{detail}</p>
                  ) : null}
                  <p className="mt-0.5 font-mono text-xs tracking-wider text-[var(--muted-foreground)]">
                    {stamp(event.at)} · AIS
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {vessel.destination || vessel.eta ? (
        <div className="relative flex gap-4">
          <span
            aria-hidden
            className={`relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
              moving
                ? 'border-[#f97316] bg-[var(--surface)] ring-4 ring-[#f97316]/25'
                : 'border-[var(--border)] bg-[var(--surface)]'
            }`}
          >
            {moving ? (
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#f97316]" />
            ) : null}
          </span>
          <div>
            <p
              className={`text-sm font-semibold ${
                moving ? 'text-[#f97316]' : 'text-[var(--muted-foreground)]'
              }`}
            >
              {t('Arrival at {port}', { port: vessel.destination ?? t('destination') })}
            </p>
            <p className="text-sm text-[var(--muted-foreground)]">
              {vessel.eta
                ? t('ETA {time}', { time: stamp(vessel.eta) })
                : t('ETA not reported')}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
