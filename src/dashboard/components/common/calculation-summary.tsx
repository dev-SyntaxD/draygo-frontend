'use client';

import { MapPin, Clock, Fuel, Gauge } from 'lucide-react';

export interface CalculationSummaryData {
  distance?: number;
  time?: number;
  fuel?: number;
  surchargePercent?: number;
}

interface CalculationSummaryProps {
  data: CalculationSummaryData;
  showFuel?: boolean;
  showSurcharge?: boolean;
}

export function CalculationSummary({
  data,
  showFuel = true,
  showSurcharge = true,
}: CalculationSummaryProps) {
  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  return (
    <div className="border-b border-[var(--border)] bg-[var(--background)] px-6 py-5">
      <div className="grid grid-cols-2 gap-4">
        {/* Distance */}
        {(data.distance ?? 0) > 0 && (
          <div className="flex items-center gap-3 rounded-lg bg-[var(--accent-brand)]/10 p-3 transition-colors hover:bg-[var(--accent-brand)]/15">
            <div className="rounded-lg bg-purple-500/20 p-2">
              <MapPin size={20} className="text-purple-500" />
            </div>
            <div>
              <div className="text-xs font-medium text-[var(--muted-foreground)]">
                Distance
              </div>
              <div className="mt-0.5 text-sm font-bold text-[var(--foreground)]">
                {(data.distance || 0).toFixed(2)} Miles
              </div>
            </div>
          </div>
        )}

        {/* Time */}
        {(data.time ?? 0) > 0 && (
          <div className="flex items-center gap-3 rounded-lg bg-[var(--accent-brand)]/10 p-3 transition-colors hover:bg-[var(--accent-brand)]/15">
            <div className="rounded-lg bg-green-500/20 p-2">
              <Clock size={20} className="text-green-500" />
            </div>
            <div>
              <div className="text-xs font-medium text-[var(--muted-foreground)]">
                Time
              </div>
              <div className="mt-0.5 text-sm font-bold text-[var(--foreground)]">
                {formatTime(data.time || 0)}
              </div>
            </div>
          </div>
        )}

        {/* Fuel */}
        {showFuel && (data.fuel ?? 0) > 0 && (
          <div className="flex items-center gap-3 rounded-lg bg-[var(--accent-brand)]/10 p-3 transition-colors hover:bg-[var(--accent-brand)]/15">
            <div className="rounded-lg bg-amber-500/20 p-2">
              <Fuel size={20} className="text-amber-500" />
            </div>
            <div>
              <div className="text-xs font-medium text-[var(--muted-foreground)]">
                Fuel
              </div>
              <div className="mt-0.5 text-sm font-bold text-[var(--foreground)]">
                {(data.fuel || 0).toFixed(2)} Gal
              </div>
            </div>
          </div>
        )}

        {/* Surcharge */}
        {showSurcharge && (data.surchargePercent ?? 0) > 0 && (
          <div className="flex items-center gap-3 rounded-lg bg-[var(--accent-brand)]/10 p-3 transition-colors hover:bg-[var(--accent-brand)]/15">
            <div className="rounded-lg bg-blue-500/20 p-2">
              <Gauge size={20} className="text-blue-500" />
            </div>
            <div>
              <div className="text-xs font-medium text-[var(--muted-foreground)]">
                Surcharge
              </div>
              <div className="mt-0.5 text-sm font-bold text-[var(--foreground)]">
                {(data.surchargePercent || 0).toFixed(1)}%
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
