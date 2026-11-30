'use client';

import { T, useI18n } from '@/dashboard/i18n';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DASHBOARD_BASE_URL } from '@/lib/site';
import { Globe, Mail, Phone, X } from 'lucide-react';
import { usePermission } from'@/dashboard/hooks/use-permission';
import type { TerminalLive } from '../api/terminal-live.api';
import { GLASS } from './terminal-live-panels';

/** Only http(s) links from stored terminal data (never javascript: or other schemes). */
export function safeUrl(raw: string | null | undefined): string | null {
  const v = raw?.trim();
  if (!v) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`;
  try {
    const url = new URL(withScheme);
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

const money = (n: number) =>
  n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });

/** Current local time at the terminal ("14:06 EST"), ticking every 30 s. */
export function useTerminalClock(timezone: string | null | undefined) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  if (!timezone) return null;
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZoneName: 'short',
    }).format(now);
  } catch {
    return null;
  }
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5">
      <dt className="shrink-0 text-[11px] text-[#9aa6b2]">
        <T>{label}</T>
      </dt>
      <dd className="min-w-0 text-right text-xs font-medium break-words">{children}</dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-white/10 pt-2">
      <h3 className="mb-1 text-[10px] font-bold tracking-wider text-[#9aa6b2] uppercase">
        <T>{title}</T>
      </h3>
      {children}
    </section>
  );
}

/**
 * The selected terminal's own record: port, operator, types, address and local time, capacity,
 * congestion and operational metrics, contact, drayage rates and photos.
 */
export function TerminalDetailsPanel({
  live,
  terminalId,
  onClose,
}: {
  live: TerminalLive | undefined;
  terminalId: string;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const canViewRates = usePermission('terminal-rate.view');
  const p = live?.profile;
  const clock = useTerminalClock(p?.timezone);
  const website = safeUrl(p?.contact?.website);
  const socials: Array<[string, string]> = [];
  for (const [label, raw] of [
    ['Instagram', p?.social?.instagram],
    ['Facebook', p?.social?.facebook],
    ['X / Twitter', p?.social?.twitter],
  ] as Array<[string, string | null | undefined]>) {
    const url = safeUrl(raw);
    if (url) socials.push([label, url]);
  }
  const phone = p?.contact?.phone ?? null;
  const email = p?.contact?.email ?? null;
  const photos = (p?.photos ?? [])
    .map((photo) => ({ ...photo, url: safeUrl(photo.url) }))
    .filter((photo): photo is { url: string; caption: string | null } => !!photo.url);
  const place = [p?.address, live?.terminal.city, live?.terminal.state, p?.zip]
    .filter(Boolean)
    .join(', ');

  return (
    <aside
      aria-label={t('Terminal details')}
      className={`${GLASS} flex flex-col overflow-hidden`}
    >
      <div className="flex items-start justify-between gap-2 border-b border-white/10 px-4 py-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-bold">{live?.terminal.name ?? '—'}</h2>
          <p className="text-[11px] text-[#9aa6b2]">
            {[live?.terminal.code, p?.port?.name].filter(Boolean).join(' · ')}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('Close')}
          className="rounded-md p-1 text-[#9aa6b2] hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>

      {!p ? (
        <p className="px-4 py-6 text-center text-xs text-[#9aa6b2]">
          <T>{'Loading...'}</T>
        </p>
      ) : (
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-3">
          {p.types.length ? (
            <div className="flex flex-wrap gap-1.5">
              {p.types.map((type) => (
                <span
                  key={type}
                  className="rounded-md bg-[#FF6A1A]/20 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#ff9a5c] uppercase"
                >
                  {type}
                </span>
              ))}
            </div>
          ) : null}
          {p.about ? (
            <p className="text-xs leading-relaxed text-[#c7d0d9]">{p.about}</p>
          ) : null}

          <dl>
            <Row label="Operator">{p.operator ?? '—'}</Row>
            <Row label="Port">{p.port ? `${p.port.name} (${p.port.code})` : '—'}</Row>
            <Row label="Address">{place || '—'}</Row>
            <Row label="Local time">{clock ?? '—'}</Row>
          </dl>

          <Section title="Capacity">
            <dl>
              <Row label="Capacity">
                {p.capacity?.capacity != null
                  ? p.capacity.capacity.toLocaleString()
                  : '—'}
              </Row>
              <Row label="Containers">
                {p.capacity?.containers != null
                  ? p.capacity.containers.toLocaleString()
                  : '—'}
              </Row>
              <Row label="Container cranes">
                {p.capacity ? (p.capacity.hasContainerCrane ? t('Yes') : t('No')) : '—'}
              </Row>
              <Row label="Gross tonnage">{p.capacity?.grossTonnage ?? '—'}</Row>
            </dl>
          </Section>

          <Section title="Operations">
            <dl>
              <Row label="Congestion">
                {(p.metrics?.congestion ?? p.congestion)
                  ? `${(p.metrics?.congestion ?? p.congestion).toFixed(1)}`
                  : '—'}
              </Row>
              <Row label="Port calls">{p.metrics?.portCalls ?? '—'}</Row>
              <Row label="Records">{p.metrics?.records ?? '—'}</Row>
              {p.metrics?.source ? <Row label="Source">{p.metrics.source}</Row> : null}
              {p.metrics ? (
                <Row label="Updated">
                  {new Date(p.metrics.updatedAt).toLocaleDateString()}
                </Row>
              ) : null}
            </dl>
          </Section>

          <Section title="Contact">
            {phone || email || website ? (
              <ul className="space-y-1 text-xs">
                {phone ? (
                  <li>
                    <a
                      href={`tel:${phone}`}
                      className="inline-flex items-center gap-1.5 hover:underline"
                    >
                      <Phone className="h-3.5 w-3.5 text-[#9aa6b2]" aria-hidden />{' '}
                      {phone}
                    </a>
                  </li>
                ) : null}
                {email ? (
                  <li>
                    <a
                      href={`mailto:${email}`}
                      className="inline-flex items-center gap-1.5 hover:underline"
                    >
                      <Mail className="h-3.5 w-3.5 text-[#9aa6b2]" aria-hidden />{' '}
                      {email}
                    </a>
                  </li>
                ) : null}
                {website ? (
                  <li>
                    <a
                      href={website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 break-all hover:underline"
                    >
                      <Globe
                        className="h-3.5 w-3.5 shrink-0 text-[#9aa6b2]"
                        aria-hidden
                      />
                      {website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                    </a>
                  </li>
                ) : null}
              </ul>
            ) : (
              <p className="text-xs text-[#9aa6b2]">—</p>
            )}
            {socials.length ? (
              <div className="mt-1.5 flex gap-3 text-[11px]">
                {socials.map(([label, url]) => (
                  <a
                    key={label}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#9aa6b2] hover:text-white hover:underline"
                  >
                    {label}
                  </a>
                ))}
              </div>
            ) : null}
          </Section>

          <Section title="Drayage rates">
            {p.rates ? (
              <p className="flex items-center justify-between gap-2 text-xs">
                <span>
                  {t('{n} active rates', { n: p.rates.count })} ·{' '}
                  {p.rates.minAmount === p.rates.maxAmount
                    ? money(p.rates.minAmount)
                    : `${money(p.rates.minAmount)}–${money(p.rates.maxAmount)}`}
                </span>
                {canViewRates ? (
                  <Link
                    href={`${DASHBOARD_BASE_URL}/dashboard/terminal-rate/${terminalId}`}
                    className="shrink-0 font-semibold text-[#ff9a5c] hover:underline"
                  >
                    <T>{'View'}</T>
                  </Link>
                ) : null}
              </p>
            ) : (
              <p className="text-xs text-[#9aa6b2]">
                <T>{'No rates set for this terminal.'}</T>
              </p>
            )}
          </Section>

          {photos.length ? (
            <Section title="Photos">
              <div className="grid grid-cols-3 gap-1.5">
                {photos.map((photo) => (
                  <a
                    key={photo.url}
                    href={photo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={photo.caption ?? undefined}
                    className="block aspect-square overflow-hidden rounded-md bg-white/5"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.url}
                      alt={photo.caption ?? t('Terminal photo')}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </a>
                ))}
              </div>
            </Section>
          ) : null}
        </div>
      )}
    </aside>
  );
}
