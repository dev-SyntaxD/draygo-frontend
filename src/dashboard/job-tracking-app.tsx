'use client';

// The dashboard's job tracking screen for one load board job, running on the website.
import DashboardProviders from './dashboard-providers';
import { JobTrackingView } from '@/dashboard/features/container-jobs/views/job-tracking-view';
import type { JobDetail } from '@/dashboard/features/container-jobs/api/container-jobs.api';

export default function JobTrackingApp(props: {
  jobId: string;
  boardJob: JobDetail | null;
  signedIn: boolean;
}) {
  return (
    <DashboardProviders>
      <JobTrackingView {...props} />
    </DashboardProviders>
  );
}
