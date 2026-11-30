'use client';

import {
  Download,
  Send,
  Cloud,
  CloudRain,
  Sun,
  CloudSnow,
  CloudDrizzle,
  Droplets,
  Wind,
  Thermometer,
} from 'lucide-react';
import { CalculationSummary } from '@/dashboard/components/common/calculation-summary';
import { Button } from '@/dashboard/components/ui/button';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/dashboard/lib/toast/use-toast';
import { creditKeys } from '@/dashboard/features/credits/api/credits.queries';
import { exportQuotePdf } from '../api/export-pdf.api';
import { useCreateQuoteMutation } from '@/dashboard/features/quote/api/quotes.mutations';
import type {
  AccessorialCharge,
  ShipmentType,
  QuoteCalculatorCalculations,
} from '../types/quote-calculator.types';

interface QuoteCalculatorBreakdownProps {
  shipmentType: ShipmentType;
  terminalName?: string;
  terminalId?: string;
  terminalTypeId?: string;
  deliveryAddress?: string;
  deliveryLatitude?: number | null;
  deliveryLongitude?: number | null;
  deliveryState?: string | null;
  deliveryCountry?: string | null;
  deliveryCounty?: string | null;
  miles: number;
  tripType: 'one' | 'round';
  fuelSurchargeMode: 'percent' | 'permile' | 'fixed' | 'none';
  selectedCharges: AccessorialCharge[];
  calculations: QuoteCalculatorCalculations;
  weight?: string;
  /** Element at the top of the form column; the totals and actions render there once priced. */
  topSlot?: HTMLElement | null;
}

function getWeatherIcon(condition: string) {
  const lowerCondition = condition.toLowerCase();

  if (lowerCondition.includes('rain')) {
    return <CloudRain size={48} className="text-blue-500" />;
  }
  if (lowerCondition.includes('drizzle')) {
    return <CloudDrizzle size={48} className="text-blue-400" />;
  }
  if (lowerCondition.includes('cloud')) {
    return <Cloud size={48} className="text-gray-400" />;
  }
  if (lowerCondition.includes('clear') || lowerCondition.includes('sunny')) {
    return <Sun size={48} className="text-yellow-500" />;
  }
  if (lowerCondition.includes('snow')) {
    return <CloudSnow size={48} className="text-blue-300" />;
  }

  return <Cloud size={48} className="text-gray-400" />;
}

export function QuoteCalculatorBreakdown({
  shipmentType,
  terminalName,
  terminalId,
  terminalTypeId,
  deliveryAddress,
  deliveryLatitude,
  deliveryLongitude,
  deliveryState,
  deliveryCountry,
  deliveryCounty,
  miles,
  tripType,
  fuelSurchargeMode,
  selectedCharges,
  calculations,
  weight,
  topSlot,
}: QuoteCalculatorBreakdownProps) {
  const router = useRouter();
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const toast = useToast();
  const queryClient = useQueryClient();
  const createQuoteMutation = useCreateQuoteMutation();

  const handleDownloadPDF = async () => {
    if (!deliveryAddress) {
      toast.error('Please enter delivery address');
      return;
    }

    if (!calculations.quoteNumber) {
      toast.error('Please complete quote calculation');
      return;
    }

    setIsGeneratingPDF(true);
    try {
      const blob = await exportQuotePdf({
        quoteNumber: calculations.quoteNumber,
        shipmentType,
        terminalName: terminalName || 'Not specified',
        deliveryAddress,
        distance: miles,
        tripType,
        fuelSurchargeMode,
        estimatedTimeMinutes: calculations.estimatedTimeMinutes,
        calculations: {
          baseRate: calculations.baseRate,
          distanceFee: calculations.distanceFee,
          containerMultiplier: calculations.containerMultiplier,
          fuelPrice: calculations.fuelPrice || 0,
          fuelSurcharge: calculations.fuelSurcharge,
          tolls: calculations.tolls,
          forwardTolls: calculations.forwardTolls,
          returnTolls: calculations.returnTolls,
          chassisCharges: calculations.chassisCharges,
          prePull: calculations.prePull,
          portCongestion: calculations.portCongestion,
          smartContractFee: calculations.smartContractFee,
          overweight: calculations.overweight,
          reefer: calculations.reefer,
          storage: calculations.storage,
          subtotal: calculations.subtotal,
          accessorialTotal: calculations.accessorialTotal,
          estimatedTotal: calculations.estimatedTotal,
        },
        selectedCharges: selectedCharges.map((charge) => ({
          name: charge.name,
          amount: charge.amount,
        })),
        validityDays: 30,
      });

      // Download file
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Quote-${calculations.quoteNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(link);

      void queryClient.invalidateQueries({
        queryKey: creditKeys.balance,
      });
      toast.success('Quote PDF downloaded.');
    } catch (error) {
      console.error('Error exporting PDF:', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to export quote';
      toast.error(errorMessage);
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const handleSendQuote = async () => {
    if (!deliveryAddress) {
      toast.error('Please enter delivery address');
      return;
    }

    if (!calculations.quoteNumber) {
      toast.error('Please complete quote calculation');
      return;
    }

    setIsSending(true);
    try {
      const oneWayDistance = tripType === 'round' ? miles / 2 : miles;

      await createQuoteMutation.mutateAsync({
        shipmentType,
        terminalTypeId: terminalTypeId || '1',
        terminalId: terminalId || undefined,
        deliveryAddress,
        deliveryLatitude: deliveryLatitude || undefined,
        deliveryLongitude: deliveryLongitude || undefined,
        state: deliveryState || undefined,
        country: deliveryCountry || undefined,
        county: deliveryCounty || undefined,
        weight,
        tripType,
        surchargeMode: fuelSurchargeMode,
        oneWayDistance,
        chargeDistance: miles,
        estimatedTimeMinutes: calculations.estimatedTimeMinutes,
        baseFare: calculations.baseRate,
        distanceFee: calculations.distanceFee,
        containerMultiplier: calculations.containerMultiplier,
        fuelPrice: calculations.fuelPrice,
        fuelSurchargeMode,
        fuelSurchargeAmount: calculations.fuelSurcharge,
        tolls: calculations.tolls,
        chassisCharges: calculations.chassisCharges,
        prePull: calculations.prePull,
        smartContractFee: calculations.smartContractFee,
        subtotal: calculations.subtotal,
        accessorialChargesTotal: calculations.accessorialTotal,
        estimatedTotal: calculations.estimatedTotal,
        selectedCharges: selectedCharges.map((charge) => ({
          id: charge.id,
          name: charge.name,
          amount: charge.amount,
        })),
      });

      toast.success('Quote saved successfully!');
    } catch (error) {
      console.error('Error saving quote:', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to save quote';
      toast.error(errorMessage);
    } finally {
      setIsSending(false);
    }
  };

  const hasQuote = calculations.quoteNumber;
  // Once there is a price, the totals and actions move to the top of the form column (topSlot),
  // so the final price is the first thing the visitor sees.
  const priced = (calculations.loadBoardTotal ?? calculations.estimatedTotal) > 0;
  const portalTop = priced && !!topSlot;
  const totalsAndActions = (
    <>
      {/* Total: the two prices, like Laravel's Load Board / Driver Express options */}
      <div className="border-t border-[var(--border)] bg-[var(--background)] px-6 py-5">
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border-2 border-[var(--accent-brand)] bg-[var(--accent-brand)]/10 px-4 py-3">
            <div className="text-xs font-semibold tracking-wide text-[var(--muted-foreground)] uppercase">
              Load Board
            </div>
            <div className="font-tabular-nums text-2xl font-black tracking-tight text-[var(--color-primary)]">
              ${(calculations.loadBoardTotal ?? calculations.estimatedTotal).toFixed(2)}
            </div>
            <div className="text-xs text-[var(--muted-foreground)]">
              Posted to carriers on the load board
            </div>
          </div>
          <div className="rounded-lg border-2 border-[var(--color-primary)] bg-[var(--color-primary)]/10 px-4 py-3">
            <div className="text-xs font-semibold tracking-wide text-[var(--muted-foreground)] uppercase">
              Driver Express
            </div>
            <div className="font-tabular-nums text-2xl font-black tracking-tight text-[var(--color-primary)]">
              $
              {(calculations.driverExpressTotal ?? calculations.estimatedTotal).toFixed(
                2,
              )}
            </div>
            <div className="text-xs text-[var(--muted-foreground)]">
              Priority matching with a driver
            </div>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-[var(--muted-foreground)]">
          * Quote is valid for 30 days from date of issue. Excludes fuel adjustments,
          detention charges, and port authority fees.
        </p>
      </div>

      {/* Action Buttons */}
      <div
        className={`border-t border-[var(--border)] bg-[var(--surface)] px-6 py-4 ${portalTop ? '' : 'sticky bottom-0 z-10'}`}
      >
        <div className="flex gap-3">
          <Button
            variant="primary"
            className="flex-1 gap-2 py-3"
            onClick={handleDownloadPDF}
            disabled={isGeneratingPDF || !hasQuote}
          >
            <Download size={16} />
            {isGeneratingPDF ? 'Generating...' : 'PDF'}
          </Button>
          <Button
            variant="primary"
            className="flex-1 gap-2 py-3"
            onClick={handleSendQuote}
            disabled={!hasQuote || isSending}
          >
            <Send size={16} />
            {isSending ? 'Saving...' : 'Send'}
          </Button>
          <Button
            variant="primary"
            className="flex-1 py-3"
            onClick={() => router.push('/dashboard/container-jobs')}
          >
            Container Jobs
          </Button>
        </div>
      </div>
    </>
  );

  return (
    <div className="sticky top-0 h-fit overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-lg">
      {/* Header */}
      {/* Weather Summary at Top */}
      {calculations.weather?.current && (
        <div className="border-b border-[var(--border)] bg-[var(--background)] px-6 py-4">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <div className="text-xs font-semibold tracking-wide text-[var(--muted-foreground)] uppercase">
                To
              </div>
              <div className="mt-2 flex items-center gap-3">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold text-[var(--foreground)]">
                      {calculations.weather.current.temp}°
                    </span>
                    <span className="text-sm text-[var(--muted-foreground)]">
                      Feels Like {calculations.weather.current.feelsLike}°
                    </span>
                  </div>
                  <div className="mt-1 text-sm text-[var(--muted-foreground)] capitalize">
                    {calculations.weather.current.condition}
                  </div>
                </div>
                {getWeatherIcon(calculations.weather.current.condition)}
              </div>
            </div>
          </div>

          {/* Weather Details Grid */}
          <div className="mt-3 grid grid-cols-3 gap-3 rounded-lg border border-[var(--accent-brand)]/20 bg-gradient-to-br from-[var(--accent-brand)]/10 to-transparent p-4">
            {/* Humidity */}
            <div className="flex flex-col items-center gap-2 rounded-lg bg-[var(--surface)] p-3 text-center transition-colors hover:bg-[var(--muted)]">
              <div className="rounded-full bg-blue-500/20 p-2">
                <Droplets size={18} className="text-blue-500" />
              </div>
              <div>
                <div className="text-xs text-[var(--muted-foreground)]">Humidity</div>
                <div className="mt-1 text-sm font-semibold text-[var(--foreground)]">
                  {calculations.weather.current.humidity}%
                </div>
              </div>
            </div>

            {/* Wind */}
            <div className="flex flex-col items-center gap-2 rounded-lg bg-[var(--surface)] p-3 text-center transition-colors hover:bg-[var(--muted)]">
              <div className="rounded-full bg-cyan-500/20 p-2">
                <Wind size={18} className="text-cyan-500" />
              </div>
              <div>
                <div className="text-xs text-[var(--muted-foreground)]">Wind</div>
                <div className="mt-1 text-sm font-semibold text-[var(--foreground)]">
                  {calculations.weather.current.wind}
                </div>
              </div>
            </div>

            {/* High/Low */}
            <div className="flex flex-col items-center gap-2 rounded-lg bg-[var(--surface)] p-3 text-center transition-colors hover:bg-[var(--muted)]">
              <div className="rounded-full bg-orange-500/20 p-2">
                <Thermometer size={18} className="text-orange-500" />
              </div>
              <div>
                <div className="text-xs text-[var(--muted-foreground)]">High/Low</div>
                <div className="mt-1 text-sm font-semibold text-[var(--foreground)]">
                  {calculations.weather.current.maxTemp}° /{' '}
                  {calculations.weather.current.minTemp}°
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Calculation Summary - Reusable Component */}
      <CalculationSummary
        data={{
          distance: calculations.distance,
          time: calculations.estimatedTimeMinutes,
          fuel: calculations.fuelGallons,
          surchargePercent: calculations.fuelSurchargePercent,
        }}
        showFuel={true}
        showSurcharge={true}
      />

      {/* Itemized Breakdown */}
      <div className="space-y-0 px-6 py-6">
        <p className="mb-3 text-xs font-semibold tracking-wide text-[var(--muted-foreground)] uppercase">
          Itemized Breakdown
        </p>

        {/* Two cards per row, so the whole breakdown fits without a long scroll. */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="flex flex-col gap-1 rounded-lg bg-[var(--accent-brand)]/5 px-3 py-2.5 text-sm">
            <div className="flex flex-col gap-0.5">
              <span className="font-medium text-[var(--foreground)]">Drayage Fee</span>
              <span className="font-tabular-nums font-bold text-[var(--color-primary)]">
                ${calculations.distanceFee.toFixed(2)}
              </span>
            </div>
            {/* Drayage Breakdown Details */}
            {(calculations.drayageTerminal ?? 0) > 0 && (
              <div className="space-y-0.5 border-l-2 border-[var(--accent-brand)]/30 pl-2 text-xs">
                {(calculations.drayageTerminal ?? 0) > 0 && (
                  <div className="flex justify-between text-[var(--muted-foreground)]">
                    <span>Terminal Rate</span>
                    <span className="font-tabular-nums">
                      ${(calculations.drayageTerminal ?? 0).toFixed(2)}
                    </span>
                  </div>
                )}
                {(calculations.drayageCounty ?? 0) > 0 && (
                  <div className="flex justify-between text-[var(--muted-foreground)]">
                    <span>County Charge</span>
                    <span className="font-tabular-nums">
                      ${(calculations.drayageCounty ?? 0).toFixed(2)}
                    </span>
                  </div>
                )}
                {(calculations.drayageRegion ?? 0) > 0 && (
                  <div className="flex justify-between text-[var(--muted-foreground)]">
                    <span>Region Surcharge</span>
                    <span className="font-tabular-nums">
                      ${(calculations.drayageRegion ?? 0).toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {(calculations.fuelCost ?? 0) > 0 && (
            <div className="flex flex-col gap-0.5 rounded-lg bg-[var(--accent-brand)]/5 px-3 py-2.5 text-sm">
              <span className="font-medium text-[var(--foreground)]">
                Fuel Cost{' '}
                <span className="text-[var(--muted-foreground)]">(6 MPG)</span>
              </span>
              <span className="font-tabular-nums font-bold text-[var(--color-primary)]">
                ${(calculations.fuelCost ?? 0).toFixed(2)}
              </span>
            </div>
          )}

          {/* Fuel Price Info - Always Show */}
          <div className="flex flex-col gap-0.5 rounded-lg bg-[var(--accent-brand)]/5 px-3 py-2.5 text-sm">
            <span className="font-medium text-[var(--foreground)]">Fuel Price</span>
            <span className="font-tabular-nums font-bold text-[var(--color-primary)]">
              ${(calculations.fuelPrice || 0).toFixed(3)}/gal
            </span>
          </div>

          <div className="flex flex-col gap-0.5 rounded-lg bg-[var(--accent-brand)]/5 px-3 py-2.5 text-sm">
            <span className="font-medium text-[var(--foreground)]">Fuel Surcharge</span>
            <span className="font-tabular-nums font-bold text-[var(--color-primary)]">
              ${(calculations.fuelSurcharge || 0).toFixed(2)}
            </span>
          </div>

          {/* Weather Forecast */}
          {calculations.weather?.forecast &&
            calculations.weather.forecast.length > 0 && (
              <div className="space-y-2 rounded-lg border border-[var(--accent-brand)]/30 bg-[var(--accent-brand)]/5 p-3 sm:col-span-2">
                <div className="text-xs font-semibold tracking-wide text-[var(--muted-foreground)] uppercase">
                  3-Day Forecast
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {calculations.weather.forecast.slice(0, 3).map((day, idx) => (
                    <div
                      key={`${day.date}-${idx}`}
                      className="flex flex-col gap-1 text-xs"
                    >
                      <div className="flex flex-col">
                        <span className="font-medium text-[var(--foreground)]">
                          {day.date}
                        </span>
                        <span className="text-[var(--muted-foreground)] capitalize">
                          {day.condition}
                        </span>
                      </div>
                      <div>
                        <div className="font-medium text-[var(--foreground)]">
                          {day.temperature}°F
                        </div>
                        <div className="text-[var(--muted-foreground)]">
                          {day.minTemp}° - {day.maxTemp}°
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          <div className="flex flex-col gap-0.5 rounded-lg bg-[var(--accent-brand)]/5 px-3 py-2.5 text-sm">
            <span className="font-medium text-[var(--foreground)]">
              Chassis Charges
            </span>
            <span className="font-tabular-nums font-bold text-[var(--color-primary)]">
              ${(calculations.chassisCharges ?? 0).toFixed(2)}
            </span>
          </div>

          <div className="flex flex-col gap-0.5 rounded-lg bg-[var(--accent-brand)]/5 px-3 py-2.5 text-sm">
            <span className="font-medium text-[var(--foreground)]">
              Long Haul (over 375 mi)
            </span>
            <span className="font-tabular-nums font-bold text-[var(--color-primary)]">
              ${(calculations.prePull ?? 0).toFixed(2)}
            </span>
          </div>

          {(calculations.congestionFee ?? 0) > 0 && (
            <div className="flex flex-col gap-0.5 rounded-lg bg-[var(--accent-brand)]/5 px-3 py-2.5 text-sm">
              <span className="font-medium text-[var(--foreground)]">
                Port Congestion
              </span>
              <span className="font-tabular-nums font-bold text-[var(--color-primary)]">
                ${(calculations.congestionFee ?? 0).toFixed(2)}
              </span>
            </div>
          )}

          <div className="flex flex-col gap-0.5 rounded-lg bg-[var(--accent-brand)]/5 px-3 py-2.5 text-sm">
            <span className="font-medium text-[var(--foreground)]">
              Smart Contract Fee
            </span>
            <span className="font-tabular-nums font-bold text-[var(--color-primary)]">
              ${(calculations.smartContractFee ?? 0).toFixed(2)}
            </span>
          </div>

          {/* Tolls - Forward */}
          {(calculations.forwardTolls ?? 0) > 0 && (
            <div className="flex flex-col gap-0.5 rounded-lg bg-[var(--accent-brand)]/5 px-3 py-2.5 text-sm">
              <span className="font-medium text-[var(--foreground)]">
                Forward Tolls
              </span>
              <span className="font-tabular-nums font-bold text-[var(--color-primary)]">
                ${(calculations.forwardTolls ?? 0).toFixed(2)}
              </span>
            </div>
          )}

          {/* Tolls - Return */}
          {(calculations.returnTolls ?? 0) > 0 && (
            <div className="flex flex-col gap-0.5 rounded-lg bg-[var(--accent-brand)]/5 px-3 py-2.5 text-sm">
              <span className="font-medium text-[var(--foreground)]">Return Tolls</span>
              <span className="font-tabular-nums font-bold text-[var(--color-primary)]">
                ${(calculations.returnTolls ?? 0).toFixed(2)}
              </span>
            </div>
          )}

          {/* Tolls - Total Section */}
          <div className="space-y-1.5 rounded-lg border-l-4 border-[var(--color-primary)] bg-[var(--accent-brand)]/5 px-3 py-2.5 sm:col-span-2">
            <div className="text-sm font-semibold text-[var(--foreground)]">
              Total
              <span className="ml-2 text-xs font-normal text-[var(--muted-foreground)]">
                Combined on-route tolls (forward + return)
              </span>
            </div>

            {/* Cash / Plate · Transponder · You pay, side by side */}
            <div className="grid grid-cols-3 gap-2 text-sm">
              <div className="flex flex-col">
                <span className="text-xs text-[var(--muted-foreground)]">
                  Cash / Plate
                </span>
                <span className="font-tabular-nums font-bold text-[var(--color-primary)]">
                  ${(calculations.tolls ?? 0).toFixed(2)}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-[var(--muted-foreground)]">
                  Transponder
                </span>
                <span className="font-tabular-nums font-bold text-[var(--color-primary)]">
                  {(calculations.tollsTransponder ?? 0) > 0
                    ? `$${(calculations.tollsTransponder ?? 0).toFixed(2)}`
                    : '—'}
                </span>
              </div>
              <div className="flex flex-col border-l border-[var(--accent-brand)]/30 pl-2">
                <span className="text-xs font-semibold text-[var(--foreground)]">
                  You pay
                </span>
                <span className="font-tabular-nums font-bold text-[var(--color-primary)]">
                  ${(calculations.tolls ?? 0).toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Overweight */}
          {(calculations.overweight ?? 0) > 0 && (
            <div className="flex flex-col gap-0.5 rounded-lg bg-[var(--accent-brand)]/5 px-3 py-2.5 text-sm">
              <span className="font-medium text-[var(--foreground)]">Overweight</span>
              <span className="font-tabular-nums font-bold text-[var(--color-primary)]">
                ${(calculations.overweight ?? 0).toFixed(2)}
              </span>
            </div>
          )}

          {/* Reefer/Layover */}
          {(calculations.reefer ?? 0) > 0 && (
            <div className="flex flex-col gap-0.5 rounded-lg bg-[var(--accent-brand)]/5 px-3 py-2.5 text-sm">
              <span className="font-medium text-[var(--foreground)]">Layover</span>
              <span className="font-tabular-nums font-bold text-[var(--color-primary)]">
                ${(calculations.reefer ?? 0).toFixed(2)}
              </span>
            </div>
          )}

          {/* Storage */}
          {(calculations.storage ?? 0) > 0 && (
            <div className="flex flex-col gap-0.5 rounded-lg bg-[var(--accent-brand)]/5 px-3 py-2.5 text-sm">
              <span className="font-medium text-[var(--foreground)]">
                Storage/Parking
              </span>
              <span className="font-tabular-nums font-bold text-[var(--color-primary)]">
                ${(calculations.storage ?? 0).toFixed(2)}
              </span>
            </div>
          )}
        </div>

        {/* Subtotal */}
        <div className="my-4 flex justify-between rounded-lg border-2 border-[var(--accent-brand)] bg-[var(--accent-brand)]/15 px-4 py-3 text-sm">
          <span className="font-bold text-[var(--foreground)]">Subtotal</span>
          <span className="font-tabular-nums font-bold text-[var(--color-primary)]">
            ${calculations.subtotal.toFixed(2)}
          </span>
        </div>

        {/* Accessorial Charges */}
        {selectedCharges.length > 0 && (
          <div className="border-t border-[var(--border)] pt-4">
            {/* Accessories Header */}
            <div className="mb-3 flex justify-between">
              <span className="font-semibold text-[var(--foreground)]">
                Accessories
              </span>
              <span className="font-tabular-nums font-semibold text-[var(--foreground)]">
                ${calculations.accessorialTotal.toFixed(2)}
              </span>
            </div>

            {/* Accessories List */}
            <div className="space-y-2">
              {selectedCharges.map((charge) => (
                <div
                  key={charge.id}
                  className="flex items-center justify-between text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[var(--muted-foreground)]">
                      • {charge.name}
                    </span>
                    {charge.isDefault && (
                      <span className="inline-flex items-center rounded bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                        default
                      </span>
                    )}
                  </div>
                  <span className="font-tabular-nums text-[var(--muted-foreground)]">
                    ${Number(charge.amount).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {!portalTop && totalsAndActions}
      {portalTop &&
        topSlot &&
        createPortal(
          <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
            {totalsAndActions}
          </div>,
          topSlot,
        )}
    </div>
  );
}
