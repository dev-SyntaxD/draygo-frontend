'use client';

import { useI18n } from '@/dashboard/i18n';
import { useMemo, useState } from 'react';
import { MapPin, Search, X } from 'lucide-react';
import type { LiveContainer, TerminalLive } from '../api/terminal-live.api';
import { GLASS, StagePill } from './terminal-live-panels';

/** Container numbers are compared without spaces or dashes ("MSCU 123456-7" = "MSCU1234567"). */
export const normalizeContainer = (v: string) =>
  v.toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Where a container is when it is not (or no longer) in the yard. */
function whereIs(c: LiveContainer, t: (s: string) => string): string {
  if (c.inYard) return t('In yard');
  if (c.stage === 'departed') return t('Left the terminal');
  if (c.leg === 'return') return t('Empty on its way back');
  return t('On the road');
}

/**
 * Search your containers at this terminal by container number (or job / driver). Picking one in
 * the yard flies the 3D view to it and pins it; otherwise it says where the container is.
 */
export function YardSearch({
  live,
  onLocate,
  initialQuery = '',
}: {
  live: TerminalLive | undefined;
  /** Prefilled search (e.g. from ?container=). */
  initialQuery?: string;
  /** A container in the yard was picked: focus it in 3D. */
  onLocate: (jobId: string) => void;
}) {
  const { t } = useI18n();
  const [q, setQ] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const results = useMemo(() => {
    const term = q.trim();
    if (!term || !live) return [];
    const n = normalizeContainer(term);
    const lower = term.toLowerCase();
    return live.containers
      .filter(
        (c) =>
          (n && normalizeContainer(c.containerNumber).includes(n)) ||
          c.jobNumber.toLowerCase().includes(lower) ||
          (c.driverName ?? '').toLowerCase().includes(lower),
      )
      .slice(0, 8);
  }, [q, live]);

  const pick = (c: LiveContainer) => {
    setOpen(false);
    setQ(c.containerNumber);
    if (c.inYard) {
      setNotice(null);
      onLocate(c.jobId);
    } else {
      setNotice(`${c.containerNumber}: ${whereIs(c, t)}`);
    }
  };

  const submit = () => {
    if (results[0]) return pick(results[0]);
    if (q.trim())
      setNotice(
        t('{container} is not one of your containers at this terminal.', {
          container: normalizeContainer(q),
        }),
      );
  };

  return (
    <div className="relative z-30 w-full sm:w-[340px]">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className={`${GLASS} flex items-center gap-2 px-3 py-2`}
      >
        <Search className="h-4 w-4 shrink-0 text-[#9aa6b2]" aria-hidden />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setNotice(null);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 150)}
          placeholder={t('Search container number…')}
          aria-label={t('Search container number')}
          className="min-w-0 flex-1 bg-transparent font-mono text-sm text-[#eef2f6] uppercase outline-none placeholder:font-sans placeholder:text-[#9aa6b2] placeholder:normal-case"
          autoComplete="off"
        />
        {q ? (
          <button
            type="button"
            aria-label={t('Clear')}
            onClick={() => {
              setQ('');
              setNotice(null);
            }}
            className="text-[#9aa6b2] hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        ) : null}
      </form>

      {open && q.trim() ? (
        <ul
          role="listbox"
          className={`${GLASS} absolute top-full right-0 left-0 z-40 mt-1 max-h-72 overflow-y-auto p-1`}
        >
          {results.length ? (
            results.map((c) => (
              <li key={c.jobId}>
                <button
                  type="button"
                  role="option"
                  aria-selected={false}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(c)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-white/10"
                >
                  <span className="min-w-0">
                    <span className="block font-mono text-sm font-semibold">
                      {c.containerNumber}
                    </span>
                    <span className="block truncate text-[11px] text-[#9aa6b2]">
                      {c.jobNumber}
                      {c.lastFreeDay ? ` · LFD ${c.lastFreeDay}` : ''}
                      {c.driverName ? ` · ${c.driverName}` : ''}
                    </span>
                  </span>
                  {c.inYard ? (
                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-emerald-300">
                      <MapPin className="h-3.5 w-3.5" aria-hidden /> {t('In yard')}
                    </span>
                  ) : c.stage ? (
                    <StagePill stage={c.stage} />
                  ) : (
                    <span className="shrink-0 text-[11px] text-[#9aa6b2]">
                      {whereIs(c, t)}
                    </span>
                  )}
                </button>
              </li>
            ))
          ) : (
            <li className="px-3 py-3 text-xs text-[#9aa6b2]">
              {t('No container of yours matches “{q}” at this terminal.', {
                q: q.trim(),
              })}
            </li>
          )}
        </ul>
      ) : null}

      {notice ? (
        <p
          role="status"
          className={`${GLASS} absolute top-full right-0 left-0 mt-1 px-3 py-2 text-xs text-amber-200`}
        >
          {notice}
        </p>
      ) : null}
    </div>
  );
}
