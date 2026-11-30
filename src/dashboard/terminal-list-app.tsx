'use client';

// The terminals list with its map, in the dashboard's dark theme. `onOpen` opens one terminal.
import DashboardProviders from './dashboard-providers';
import { TerminalsView } from '@/dashboard/features/terminal/views/terminals-view';
import type { PublicTerminal } from '@/lib/terminals-api';

export default function TerminalListApp({ onOpen }: { onOpen: (t: PublicTerminal) => void }) {
  return (
    <DashboardProviders>
      <TerminalsView onOpen={onOpen} />
    </DashboardProviders>
  );
}
