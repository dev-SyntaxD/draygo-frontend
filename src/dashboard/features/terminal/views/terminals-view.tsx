'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Building2, Loader2, MapPin, Search } from 'lucide-react';
import {
  fetchTerminals,
  terminalCity,
  terminalCoords,
  type PublicTerminal,
} from '@/lib/terminals-api';

const TerminalsMap = dynamic(() => import('../components/terminals-map'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-[var(--muted-foreground)]">
      Loading map…
    </div>
  ),
});

const CARD =
  'rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_1px_2px_rgba(16,24,40,0.04)]';
const PRIMARY = 'bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90';

/**
 * Terminals from the Draygo API: the searchable list on the left, a map of them on the right.
 * `onOpen` opens the live yard view of one terminal.
 */
export function TerminalsView({ onOpen }: { onOpen: (t: PublicTerminal) => void }) {
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState<PublicTerminal[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // All terminals A-Z when the box is empty, a ranked search as the visitor types.
  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    const timer = setTimeout(
      () => {
        fetchTerminals(search, ctrl.signal, 50)
          .then((list) => {
            setRows(list);
            setFailed(false);
          })
          .catch(() => {
            if (!ctrl.signal.aborted) {
              setRows([]);
              setFailed(true);
            }
          })
          .finally(() => {
            if (!ctrl.signal.aborted) setLoading(false);
          });
      },
      search.trim() ? 250 : 0,
    );
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [search, attempt]);

  const pins = useMemo(
    () =>
      rows.flatMap((t) => {
        const c = terminalCoords(t);
        return c ? [{ id: t.id, name: t.name, code: t.code, ...c }] : [];
      }),
    [rows],
  );
  const onSelect = useCallback((id: string) => {
    setSelectedId(id);
    // Bring the matching row into view in the list.
    document.getElementById(`terminal-row-${id}`)?.scrollIntoView({ block: 'nearest' });
  }, []);

  return (
    <div className="terminals-root flex flex-col gap-4 bg-[var(--background)] lg:h-[calc(100vh-120px)] lg:flex-row">
      {/* Left: search and the terminals. Right: where they are. */}
      <div className="flex min-h-0 flex-col gap-4 lg:w-[420px] lg:shrink-0">
        <div>
          <Link
            href="/"
            className="mb-2 inline-flex items-center gap-1 text-sm text-[var(--muted-foreground)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden /> Back to home
          </Link>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[var(--foreground)]">
            <Building2 className="h-5 w-5 shrink-0" aria-hidden /> Terminals
          </h1>
          <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
            Search for a terminal and open its live yard view.
          </p>
        </div>

        <section className={`${CARD} flex min-h-0 flex-1 flex-col p-4`}>
          <div className="relative mb-3">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]"
              aria-hidden
            />
            <input
              aria-label="Search terminals"
              placeholder="Search name, code, operator or city"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] pr-3 pl-9 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)]"
            />
          </div>

          <ul className="max-h-[420px] min-h-0 flex-1 space-y-1 overflow-y-auto lg:max-h-none">
            {rows.length === 0 ? (
              <li className="px-2 py-8 text-center text-sm text-[var(--muted-foreground)]">
                {loading ? (
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading terminals…
                  </span>
                ) : failed ? (
                  <>
                    Couldn&apos;t load the terminals.{' '}
                    <button
                      type="button"
                      className="underline"
                      onClick={() => setAttempt((n) => n + 1)}
                    >
                      Try again
                    </button>
                  </>
                ) : (
                  'No terminals found'
                )}
              </li>
            ) : (
              rows.map((t) => {
                const on = t.id === selectedId;
                const place = terminalCity(t);
                return (
                  <li key={t.id} id={`terminal-row-${t.id}`}>
                    <div
                      role="button"
                      tabIndex={0}
                      aria-pressed={on}
                      onClick={() => setSelectedId(t.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedId(t.id);
                        }
                      }}
                      className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
                        on
                          ? 'border-[var(--primary)] bg-[color-mix(in_srgb,var(--primary)_8%,transparent)]'
                          : 'border-transparent hover:bg-[var(--muted)]/40'
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-[var(--foreground)]">
                          {t.name}
                        </span>
                        <span className="block truncate text-xs text-[var(--muted-foreground)]">
                          {[t.code, t.operator, place].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpen(t);
                        }}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${PRIMARY}`}
                      >
                        <MapPin className="h-3.5 w-3.5" aria-hidden /> Track
                      </button>
                    </div>
                  </li>
                );
              })
            )}
          </ul>
          {!failed && rows.length >= (search.trim() ? 50 : 100) ? (
            <p className="mt-2 text-xs text-[var(--muted-foreground)]">
              Showing the first {rows.length} terminals. Search to find a specific one.
            </p>
          ) : null}
        </section>
      </div>

      <div
        className={`${CARD} relative h-[420px] overflow-hidden lg:h-auto lg:min-w-0 lg:flex-1`}
      >
        <TerminalsMap terminals={pins} selectedId={selectedId} onSelect={onSelect} />
        {!loading && rows.length > 0 && pins.length === 0 ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-4">
            <span className="rounded-full bg-[var(--surface)]/95 px-3 py-1.5 text-xs font-semibold text-[var(--muted-foreground)] shadow">
              No map locations for these terminals yet
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
