// Website copy of the parts of apps/dashboard features/container-jobs/api/container-jobs.api.ts
// that the job tracking screen needs: one job (GET /jobs/:id) and its events (GET /jobs/:id/events).
import { apiClient } from '@/dashboard/lib/api/client';

type Envelope<T> = { success: boolean; message: string; data: T };

export interface JobEvent {
  id: string;
  type: string;
  fromStatus: string | null;
  toStatus: string | null;
  label: string | null;
  notes: string | null;
  actor: { id: string; name: string; role: string } | null;
  metadata: Record<string, unknown> | null;
  at: string;
}

export interface JobParty {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
}

/**
 * The fields of GET /jobs/:id this screen reads. A carrier that is not a party gets the board view
 * (no parties, contacts or milestones), so everything is optional.
 */
export interface JobDetail {
  id: string;
  jobNumber?: string;
  status?: { value?: string; label: string; color: string } | string;
  statusPlace?: string;
  containerNumber?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  assignedDriver?: JobParty | null;
  assignedCarrier?: JobParty | null;
  driver?: JobParty | string | null;
  startJob?: string | null;
  terminal_in?: string | null;
  terminal_out?: string | null;
  warehouse_in?: string | null;
  warehouse_out?: string | null;
  return_terminal?: string | null;
  job_completed?: string | null;
  pickupAddress?: string | null;
  pickupDate?: string | null;
  pickupTime?: string | null;
  dropoffAddress?: string | null;
  dropoffCity?: string | null;
  dropoffState?: string | null;
  dropoffDate?: string | null;
  dropoffTime?: string | null;
  distance?: string | null;
  loadType?: string | null;
  jobType?: string | null;
  jobStatus?: string | null;
  tripType?: string | null;
  grossWeight?: string | number | null;
  originCoords?: { lat: number; lng: number } | null;
  destinationCoords?: { lat: number; lng: number } | null;
  routePoints?: Array<{ latitude: number; longitude: number }>;
}

export const containerJobsApi = {
  getById: async (id: string): Promise<JobDetail> =>
    (await apiClient.get<Envelope<JobDetail>>(`/api/v1/jobs/${encodeURIComponent(id)}`))
      .data,
  getEvents: async (id: string): Promise<JobEvent[]> => {
    const response = await apiClient.get<Envelope<JobEvent[]>>(
      `/api/v1/jobs/${encodeURIComponent(id)}/events`,
    );
    return Array.isArray(response.data) ? response.data : [];
  },
};
