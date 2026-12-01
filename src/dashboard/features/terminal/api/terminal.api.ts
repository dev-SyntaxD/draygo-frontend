import { isUsTerminal } from '@/lib/terminals-api';
import { apiClient } from '@/dashboard/lib/api/client';
import type {
  TerminalResponse,
  TerminalsListResponse,
  CreateTerminalInput,
  UpdateTerminalInput,
  TerminalGeofenceResponse,
} from '../types/terminal.types';

export async function fetchTerminals(
  params?: Record<string, string | number | undefined>,
): Promise<TerminalsListResponse> {
  const queryParams: Record<string, string | number | boolean | undefined> = {};
  if (params?.cursor) queryParams.cursor = params.cursor;
  if (params?.limit) queryParams.limit = params.limit;
  if (params?.sortBy) queryParams.sortBy = params.sortBy;
  if (params?.sortOrder) queryParams.sortOrder = params.sortOrder;
  if (params?.search) queryParams.search = params.search;
  if (params?.terminalTypeId) queryParams.terminalTypeId = params.terminalTypeId;

  // Website: US port terminals only (see isUsTerminal). Ask for full pages so a page still has
  // US terminals after the filter.
  queryParams.limit = 100;
  const response = await apiClient.get<TerminalsListResponse>('/api/v1/terminal', {
    params: queryParams,
  });
  const page = response?.data;
  if (page && Array.isArray(page.data)) {
    page.data = page.data.filter((t) => isUsTerminal(t));
  }
  return response;
}

export async function fetchTerminal(id: string): Promise<TerminalResponse> {
  const response = await apiClient.get<TerminalResponse>(
    `/api/v1/terminal/${encodeURIComponent(id)}`,
  );
  return response;
}

/** The terminal's geofence, read from Traccar; null when it has none. */
export async function fetchTerminalGeofence(
  id: string,
): Promise<TerminalGeofenceResponse> {
  return apiClient.get<TerminalGeofenceResponse>(
    `/api/v1/terminal/${encodeURIComponent(id)}/geofence`,
  );
}

export async function createTerminal(
  input: CreateTerminalInput,
): Promise<TerminalResponse> {
  const response = await apiClient.post<TerminalResponse>('/api/v1/terminal', input);
  return response;
}

export async function updateTerminal(
  id: string,
  input: UpdateTerminalInput,
): Promise<TerminalResponse> {
  const response = await apiClient.patch<TerminalResponse>(
    `/api/v1/terminal/${encodeURIComponent(id)}`,
    input,
  );
  return response;
}

export async function deleteTerminal(id: string): Promise<TerminalResponse> {
  const response = await apiClient.delete<TerminalResponse>(
    `/api/v1/terminal/${encodeURIComponent(id)}`,
  );
  return response;
}

export async function updateTerminalStatus(
  id: string,
  status: boolean,
): Promise<TerminalResponse> {
  const response = await apiClient.patch<TerminalResponse>(
    `/api/v1/terminal/${encodeURIComponent(id)}/status`,
    { status },
  );
  return response;
}
