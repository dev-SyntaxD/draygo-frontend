'use client';

// The dashboard's quote calculator, running on the website with the signed-in user's session.
import DashboardProviders from './dashboard-providers';
import { QuoteCalculator } from '@/dashboard/features/quote-calculator/components';

export default function QuoteCalculatorApp() {
  return (
    <DashboardProviders>
      <QuoteCalculator />
    </DashboardProviders>
  );
}
