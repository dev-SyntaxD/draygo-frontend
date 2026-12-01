'use client';

// Website copy of the dashboard's Quote Summary, reduced to what the website shows: once the
// quote is priced, the result card (QuoteResult, DrayageRate estimate layout) at the top of the
// form column. Before a quote nothing is shown (no empty $0.00 summary).
import { createPortal } from 'react-dom';
import { QuoteResult } from './quote-result';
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
  /** Labels for the priced result (route card chips). */
  terminalTypeName?: string;
  containerTypeName?: string;
  weightLabel?: string;
  /** "New quote": back to the form. */
  onNewQuote?: () => void;
  /** For the quote PDF: toll crossings and drive time (seconds) from the route response. */
  tollStops?: Array<{
    name: string;
    lat: number;
    lng: number;
    cash: number;
    transponder: number;
  }>;
  durationSeconds?: number;
}

export function QuoteCalculatorBreakdown({
  shipmentType,
  terminalName,
  // terminalId, terminalTypeId, delivery coordinates/state/country/county and weight were only
  // used by the website-removed "Send" (save quote) button; still accepted from the calculator.
  deliveryAddress,
  miles,
  tripType,
  selectedCharges,
  calculations,
  topSlot,
  terminalTypeName,
  containerTypeName,
  weightLabel,
  onNewQuote,
  tollStops,
  durationSeconds,
}: QuoteCalculatorBreakdownProps) {
  const priced = (calculations.loadBoardTotal ?? calculations.estimatedTotal) > 0;
  if (!priced || !topSlot) return null;
    return createPortal(
      <QuoteResult
        calculations={calculations}
        miles={miles}
        terminalName={terminalName}
        terminalTypeName={terminalTypeName}
        deliveryAddress={deliveryAddress}
        tripType={tripType}
        shipmentType={shipmentType}
        containerTypeName={containerTypeName}
        weightLabel={weightLabel}
        selectedCharges={selectedCharges}
        tollStops={tollStops}
        durationSeconds={durationSeconds}
        onNewQuote={() => onNewQuote?.()}
      />,
      topSlot,
    );
}
