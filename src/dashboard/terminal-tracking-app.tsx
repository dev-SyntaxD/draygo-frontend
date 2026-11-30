'use client';

// The dashboard's terminal tracking screen (live 3D yard), running on the website with the
// signed-in user's session. `terminalId` is the Draygo terminal id.
import DashboardProviders from './dashboard-providers';
import { TerminalTrackingView } from '@/dashboard/features/terminal/views/terminal-tracking-view';

export default function TerminalTrackingApp({ terminalId }: { terminalId: string }) {
  return (
    <DashboardProviders>
      <TerminalTrackingView terminalId={terminalId} />
    </DashboardProviders>
  );
}
