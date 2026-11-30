'use client';

// The dashboard's vessel tracking screen, running on the website with the signed-in user's session.
import DashboardProviders from './dashboard-providers';
import { VesselTrackingView } from '@/dashboard/features/vessel-tracking/views/vessel-tracking-view';
import { DASHBOARD_BASE_URL } from '@/lib/site';

export default function VesselTrackingApp() {
  return (
    <DashboardProviders>
      <VesselTrackingView
        jobBasePath={`${DASHBOARD_BASE_URL}/dashboard/container-jobs`}
        vesselBasePath={`${DASHBOARD_BASE_URL}/dashboard/vessels`}
      />
    </DashboardProviders>
  );
}
