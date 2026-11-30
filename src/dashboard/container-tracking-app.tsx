'use client';

// The dashboard's container tracking screen, running on the website with the signed-in user's session.
import DashboardProviders from './dashboard-providers';
import { ContainerTrackingView } from '@/dashboard/features/container-tracking/views/container-tracking-view';

export default function ContainerTrackingApp() {
  return (
    <DashboardProviders>
      <ContainerTrackingView />
    </DashboardProviders>
  );
}
