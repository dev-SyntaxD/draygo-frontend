'use client';

// The priced quote, laid out like the DrayageRate estimate page (drayagerate-service
// apps/web/src/components/estimate/EstimateResult.tsx): route card, offer price with tabs, the
// full cost summary with a bar and share per line, the all-in total and the actions. Draygo's
// red replaces DrayRate's blue. All figures come from the calculator's quote response.
import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import type { EstimatePayload, QuoteResponse } from '@/lib/quote-pdf';
import type {
  AccessorialCharge,
  QuoteCalculatorCalculations,
  ShipmentType,
} from '../types/quote-calculator.types';

const RED = 'var(--color-primary, #fc0b05)';

const TONES = {
  blue: 'bg-[#3b82f6]',
  red: 'bg-red-500',
  amber: 'bg-amber-500',
  green: 'bg-emerald-500',
  gray: 'bg-white/35',
} as const;

type CostRow = {
  label: string;
  detail?: string;
  amount: number;
  tone: keyof typeof TONES;
  child?: boolean;
};

const usd = (n: number) =>
  n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  });

const SHIPMENT_LABEL: Record<ShipmentType, string> = {
  import: 'Import',
  export: 'Export',
  empty: 'Empty',
  street_turn: 'Street turn',
  port_to_port: 'Port → Port',
};

function Label({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] font-bold tracking-[0.14em] text-[var(--muted-foreground)] uppercase">
      {children}
    </p>
  );
}

function Amount({ amount, total }: { amount: number; total: number }) {
  return (
    <div className="shrink-0 text-right">
      <p className="text-[13px] font-bold tabular-nums">{usd(amount)}</p>
      <p className="font-mono text-[10px] text-[var(--muted-foreground)]">
        {total ? ((amount / total) * 100).toFixed(2) : '0.00'}%
      </p>
    </div>
  );
}

/** One numbered cost line with a bar sized relative to the largest line. */
function CostLine({
  index,
  row,
  total,
  max,
}: {
  index: number | null;
  row: CostRow;
  total: number;
  max: number;
}) {
  const width = row.amount > 0 ? Math.max(2, (row.amount / max) * 100) : 0;
  return (
    <li className="flex gap-3 border-b border-white/[0.06] px-4 py-3">
      <span className="w-4 shrink-0 pt-0.5 text-[11px] font-semibold text-[var(--muted-foreground)] tabular-nums">
        {index ?? ''}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p
              className={`truncate text-[13px] ${row.child ? 'font-semibold text-[var(--foreground)]/80' : 'font-bold'}`}
            >
              {row.label}
            </p>
            {row.detail ? (
              <p className="truncate text-[11px] text-[var(--muted-foreground)]">
                {row.detail}
              </p>
            ) : null}
          </div>
          <Amount amount={row.amount} total={total} />
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
          <div
            className={`h-full rounded-full ${TONES[row.tone]}`}
            style={{ width: `${width}%` }}
          />
        </div>
      </div>
    </li>
  );
}

export function QuoteResult({
  calculations: c,
  miles,
  terminalName,
  terminalTypeName,
  deliveryAddress,
  tripType,
  shipmentType,
  containerTypeName,
  weightLabel,
  selectedCharges,
  tollStops = [],
  durationSeconds = 0,
  onNewQuote,
}: {
  calculations: QuoteCalculatorCalculations;
  miles: number;
  terminalName?: string;
  terminalTypeName?: string;
  deliveryAddress?: string;
  tripType: 'one' | 'round';
  shipmentType: ShipmentType;
  containerTypeName?: string;
  weightLabel?: string;
  selectedCharges: AccessorialCharge[];
  /** Toll crossings on the route (forward + return), for the PDF's plaza table. */
  tollStops?: Array<{
    name: string;
    lat: number;
    lng: number;
    cash: number;
    transponder: number;
  }>;
  /** Drive time, forward + return, in seconds. */
  durationSeconds?: number;
  onNewQuote: () => void;
}) {
  const [offer, setOffer] = useState<'board' | 'express'>('board');
  const [pdfBusy, setPdfBusy] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(true);

  const board = c.loadBoardTotal ?? c.estimatedTotal;
  const express = c.driverExpressTotal ?? c.estimatedTotal;
  const total = offer === 'board' ? board : express;
  const minutes = c.estimatedTimeMinutes ?? 0;
  const driveTime = minutes ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : '—';
  const perMile = miles ? (total / miles).toFixed(2) : '—';
  const weather = c.weather?.current;

  const tolls = (c.forwardTolls ?? 0) + (c.returnTolls ?? 0) || c.tolls || 0;
  const otherFees =
    (c.overweight ?? 0) +
    (c.prePull ?? 0) +
    (c.reefer ?? 0) +
    (c.smartContractFee ?? 0);
  const drayage = c.distanceFee ?? 0;
  const fuel = c.fuelCost ?? 0;
  const componentSum =
    drayage +
    fuel +
    c.fuelSurcharge +
    tolls +
    (c.chassisCharges ?? 0) +
    (c.congestionFee ?? 0) +
    otherFees;
  // Anything the API prices that isn't itemised, so the lines add up to the subtotal.
  const residual = c.subtotal - componentSum;
  // Draygo adds a pickup-state add-on on top of subtotal + accessorials for each offer.
  const addOn = Math.max(0, total - c.subtotal - c.accessorialTotal);
  const offerName = offer === 'board' ? 'Load board' : 'Driver Express';

  const rows: CostRow[] = [
    {
      label: 'Drayage',
      detail: `${(c.drayageCounty ?? 0) || (c.drayageRegion ?? 0) ? 'Terminal + county rate' : 'Terminal rate'} · ${miles.toFixed(0)} mi`,
      amount: drayage,
      tone: 'blue',
    },
    {
      label: 'Base Fuel',
      detail:
        c.fuelGallons && c.fuelPrice
          ? `${c.fuelGallons.toFixed(1)} gal × $${c.fuelPrice.toFixed(2)}`
          : undefined,
      amount: fuel,
      tone: 'red',
    },
    {
      label: `+ Fuel Surcharge FSC ${(c.fuelSurchargePercent ?? 0).toFixed(1)}%`,
      amount: c.fuelSurcharge,
      tone: 'red',
      child: true,
    },
    {
      label: 'Tolls',
      detail: c.returnTolls ? 'Forward + return' : 'Forward',
      amount: tolls,
      tone: 'amber',
    },
    { label: 'Chassis Fee', amount: c.chassisCharges ?? 0, tone: 'blue' },
    {
      label: 'Port / Terminal Fees',
      detail: 'Port congestion',
      amount: c.congestionFee ?? 0,
      tone: 'blue',
    },
    ...(otherFees >= 0.01
      ? [
          {
            label: 'Other Fees',
            detail: [
              c.overweight ? 'overweight' : '',
              c.prePull ? 'long haul' : '',
              c.reefer ? 'layover' : '',
              c.smartContractFee ? 'smart contract' : '',
            ]
              .filter(Boolean)
              .join(', '),
            amount: otherFees,
            tone: 'blue' as const,
          },
        ]
      : []),
    ...(Math.abs(residual) >= 0.01
      ? [{ label: 'Other charges', amount: residual, tone: 'gray' as const }]
      : []),
    ...selectedCharges.map((a) => ({
      label: a.name,
      amount: Number(a.amount),
      tone: 'gray' as const,
    })),
  ];
  const costSubtotal = c.subtotal + c.accessorialTotal;
  const maxAmount = Math.max(...rows.map((r) => r.amount), addOn, 1);

  /** The quote PDF, same layout as DrayageRate's (src/lib/quote-pdf.ts), for the chosen offer. */
  const downloadPdf = async () => {
    setPdfBusy(true);
    try {
      const payload: EstimatePayload = {
        refId: c.quoteNumber || 'DRAYGO-QUOTE',
        labels: {
          shipmentType: SHIPMENT_LABEL[shipmentType],
          terminalType: terminalTypeName || 'Drayage',
          terminal: terminalName || '—',
          destination: deliveryAddress || '—',
          containerType: containerTypeName || '—',
          weight: weightLabel || '—',
          tripType: tripType === 'round' ? 'Round trip' : 'One way',
        },
      };
      const quote: QuoteResponse = {
        pricing: {
          distanceMiles: miles,
          gallons: c.fuelGallons ?? 0,
          durationSeconds: durationSeconds || (c.estimatedTimeMinutes ?? 0) * 60,
          milesPerGallon: 6,
          gasPrice: c.fuelPrice ?? 0,
          fuelCost: fuel,
          surchargePercent: c.fuelSurchargePercent ?? 0,
          fuelSurcharge: c.fuelSurcharge,
          drayagePrice: drayage,
          drayageTerminal: c.drayageTerminal ?? 0,
          drayageCounty: c.drayageCounty ?? 0,
          drayageRegion: c.drayageRegion ?? 0,
          portCongestion: c.congestionFee ?? 0,
          overweight: c.overweight ?? 0,
          chassis: c.chassisCharges ?? 0,
          layover: c.reefer ?? 0,
          prePull: c.prePull ?? 0,
          smartContractFee: c.smartContractFee ?? 0,
          forwardTolls: c.forwardTolls ?? 0,
          returnTolls: c.returnTolls ?? 0,
          tollsCash: tolls,
          // No transponder price from the API: same as cash (no "you save" line).
          tollsTransponder:
            (c.tollsTransponder ?? 0) > 0 ? (c.tollsTransponder as number) : tolls,
          subtotal: c.subtotal,
          accessorialTotal: c.accessorialTotal,
          accessorials: selectedCharges.map((a) => ({
            id: a.id,
            name: a.name,
            amount: Number(a.amount),
          })),
          loadBoardTotal: board,
          driverExpressTotal: express,
        },
        route: {
          tollStops: tollStops.map((t, i) => ({ id: String(i), ...t })),
        },
        weather: weather
          ? { current: { temp: weather.temp, condition: weather.condition } }
          : null,
      };
      const { downloadEstimatePdf } = await import('@/lib/quote-pdf');
      await downloadEstimatePdf(payload, quote, offer);
    } catch {
      window.alert('Could not generate the PDF. Please try again.');
    } finally {
      setPdfBusy(false);
    }
  };

  const card = 'rounded-xl border border-[var(--border)] bg-[var(--surface)]';

  return (
    <div className="space-y-3">
      {/* Actions, at the top so they are in reach right away */}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pdfBusy}
          onClick={() => void downloadPdf()}
          className="flex h-10 items-center gap-1.5 rounded-md border border-[var(--border)] px-3.5 text-xs font-bold text-[var(--foreground)]/85 transition hover:bg-white/10 disabled:cursor-wait disabled:opacity-60"
        >
          {pdfBusy ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <Download className="h-4 w-4" aria-hidden />
          )}
          {pdfBusy ? 'Generating…' : 'Download PDF'}
        </button>
        <button
          type="button"
          onClick={onNewQuote}
          className="flex h-10 flex-1 items-center justify-center rounded-md px-4 text-sm font-black text-white transition hover:brightness-110"
          style={{ background: RED }}
        >
          New instant quote →
        </button>
      </div>

      {/* Route */}
      <div className={`${card} p-4`}>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-400 uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Live rate
          </span>
          <div className="flex items-center gap-2 text-[11px] text-[var(--muted-foreground)]">
            {weather ? (
              <span className="inline-flex items-center gap-1 capitalize">
                <span className="font-semibold text-[var(--foreground)]/80">
                  {Math.round(weather.temp)}°
                </span>
                {weather.condition}
              </span>
            ) : null}
            {c.quoteNumber ? (
              <span className="font-semibold">{c.quoteNumber}</span>
            ) : null}
          </div>
        </div>

        <ol className="mt-3">
          <li className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-black text-white"
                style={{ background: RED }}
              >
                A
              </span>
              <span className="my-1 w-px flex-1 border-l border-dashed border-white/20" />
            </div>
            <div className="min-w-0 pb-3">
              <Label>Pickup · {terminalTypeName || 'Drayage'}</Label>
              <p className="truncate text-[15px] font-bold" title={terminalName}>
                {terminalName || '—'}
              </p>
              <p className="mt-1.5 inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-[var(--muted-foreground)]">
                <span>{miles.toFixed(1)} mi</span>
                <span>{driveTime}</span>
                <span>{tripType === 'round' ? 'Round trip' : 'One way'}</span>
              </p>
            </div>
          </li>
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2563eb] text-[11px] font-black text-white">
              B
            </span>
            <div className="min-w-0">
              <Label>Delivery</Label>
              <p className="truncate text-[15px] font-bold" title={deliveryAddress}>
                {deliveryAddress || '—'}
              </p>
            </div>
          </li>
        </ol>

        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/[0.07] pt-3">
          {[SHIPMENT_LABEL[shipmentType], containerTypeName, weightLabel]
            .filter(Boolean)
            .map((chip) => (
              <span
                key={chip}
                className="rounded bg-white/[0.06] px-2 py-0.5 text-[11px] font-medium text-[var(--foreground)]/70"
              >
                {chip}
              </span>
            ))}
        </div>
      </div>

      {/* Price */}
      <div className={`${card} p-4`}>
        <div
          className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--background)] p-1"
          role="tablist"
          aria-label="Offer"
        >
          {(
            [
              ['board', 'Load board', board],
              ['express', 'Driver express', express],
            ] as const
          ).map(([key, label, value]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={offer === key}
              onClick={() => setOffer(key)}
              className={`flex flex-col items-start gap-0.5 rounded-md px-3 py-1.5 text-xs font-bold transition sm:flex-row sm:items-center sm:justify-between sm:gap-2 ${
                offer === key
                  ? 'text-white shadow-md'
                  : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
              }`}
              style={offer === key ? { background: RED } : undefined}
            >
              <span className="whitespace-nowrap">{label}</span>
              <span className="tabular-nums opacity-80">{usd(value)}</span>
            </button>
          ))}
        </div>
        <div className="mt-3 flex items-end justify-between gap-3">
          <div>
            <p className="text-[2.25rem] leading-none font-black tracking-tight tabular-nums">
              {usd(total)}
            </p>
            <p className="mt-1.5 text-[11px] text-[var(--muted-foreground)]">
              {offer === 'board'
                ? 'Posted to carriers on the load board'
                : 'Priority matching with a driver'}{' '}
              · all-in
            </p>
          </div>
          <span className="rounded-md bg-white/[0.06] px-2 py-1 text-right text-[11px] leading-tight text-[var(--muted-foreground)]">
            <span className="block font-bold text-[var(--foreground)] tabular-nums">
              ${perMile}
            </span>
            per mile
          </span>
        </div>
      </div>

      {/* Full cost summary */}
      <div className={`${card} overflow-hidden`}>
        <button
          type="button"
          aria-expanded={summaryOpen}
          onClick={() => setSummaryOpen((o) => !o)}
          className="flex w-full items-center gap-2.5 border-b border-white/[0.07] px-4 py-3 text-left"
        >
          <span className="flex-1 text-sm font-black">Full cost summary</span>
          <span
            className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-widest uppercase"
            style={
              offer === 'board'
                ? { background: 'rgba(252,11,5,0.15)', color: '#ff6b66' }
                : { background: 'rgba(59,130,246,0.15)', color: '#93c5fd' }
            }
          >
            {offerName}
          </span>
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={`h-4 w-4 text-[var(--muted-foreground)] transition-transform ${summaryOpen ? 'rotate-180' : ''}`}
          >
            <path d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {summaryOpen ? (
          <ol>
            {(() => {
              let n = 0;
              return rows.map((r) => {
                if (!r.child) n += 1;
                return (
                  <CostLine
                    key={r.label}
                    index={r.child ? null : n}
                    row={r}
                    total={total}
                    max={maxAmount}
                  />
                );
              });
            })()}

            <li className="flex items-start justify-between gap-3 bg-white/[0.03] px-4 py-3">
              <div className="pl-7">
                <p className="text-[13px] font-bold">Cost subtotal</p>
                <p className="text-[11px] text-[var(--muted-foreground)]">
                  (before matching fee)
                </p>
              </div>
              <Amount amount={costSubtotal} total={total} />
            </li>

            {addOn >= 0.01 ? (
              <CostLine
                index={rows.filter((r) => !r.child).length + 1}
                row={{
                  label: `${offerName} fee`,
                  detail:
                    offer === 'board'
                      ? 'Posted to carriers on the load board'
                      : 'Draygo assigns the driver',
                  amount: addOn,
                  tone: 'green',
                }}
                total={total}
                max={maxAmount}
              />
            ) : null}
          </ol>
        ) : null}

        <div className="flex items-start justify-between gap-3 border-t border-[var(--border)] px-4 py-3.5">
          <div className="flex gap-2.5">
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="mt-0.5 h-4 w-4 text-emerald-400"
            >
              <path d="M5 13l4 4L19 7" />
            </svg>
            <div>
              <p className="text-[13px] font-black tracking-wide uppercase">
                Total all-in drayage rate
              </p>
              <p className="text-[11px] text-[var(--muted-foreground)]">
                ${perMile} / mi · {miles.toFixed(0)} mi
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xl font-black text-amber-300 tabular-nums">
              {usd(total)}
            </p>
            <p className="font-mono text-[10px] text-[var(--muted-foreground)]">100%</p>
          </div>
        </div>
      </div>

      <p className="px-1 text-[11px] leading-relaxed text-[var(--muted-foreground)]">
        Valid 30 days from issue. Excludes fuel adjustments, detention and port
        authority fees.
      </p>

    </div>
  );
}
