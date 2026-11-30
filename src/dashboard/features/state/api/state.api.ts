import type { PaginationParams } from '@/dashboard/types/shared-types';
import { apiClient } from '@/dashboard/lib/api/client';
import type {
  CreateStateResponse,
  GetStatesResponse,
  GetStateResponse,
  UpdateStateResponse,
  DeleteStateResponse,
  UpdateStateStatusResponse,
  StateInput,
} from '../types/state.types';

export interface StateQueryParams extends PaginationParams {
  countryId?: string;
}

export async function fetchStates(
  params?: StateQueryParams,
): Promise<GetStatesResponse> {
  const queryParams: Record<string, string | number | boolean | undefined> = {};

  if (params?.cursor) {
    queryParams.cursor = params.cursor;
  }
  if (params?.limit) {
    queryParams.limit = params.limit;
  }
  if (params?.sortBy) {
    queryParams.sortBy = params.sortBy;
  }
  if (params?.sortOrder) {
    queryParams.sortOrder = params.sortOrder;
  }
  if (params?.countryId) {
    queryParams.countryId = params.countryId;
  }
  if (params?.search) {
    queryParams.search = params.search;
  }

  const response = await apiClient.get<GetStatesResponse>('/api/v1/state', {
    params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
  });

  return response;
}

export async function fetchState(idOrName: string | number): Promise<GetStateResponse> {
  const response = await apiClient.get<GetStateResponse>(
    `/api/v1/state/${encodeURIComponent(String(idOrName))}`,
  );
  return response;
}

export async function createState(input: StateInput): Promise<CreateStateResponse> {
  const response = await apiClient.post<CreateStateResponse>('/api/v1/state', input);
  return response;
}

export async function updateState(
  idOrName: string | number,
  input: Partial<StateInput>,
): Promise<UpdateStateResponse> {
  const response = await apiClient.patch<UpdateStateResponse>(
    `/api/v1/state/${encodeURIComponent(String(idOrName))}`,
    input,
  );
  return response;
}

export async function deleteState(
  idOrName: string | number,
): Promise<DeleteStateResponse> {
  const response = await apiClient.delete<DeleteStateResponse>(
    `/api/v1/state/${encodeURIComponent(String(idOrName))}`,
  );
  return response;
}

export async function updateStateStatus(
  id: string | number,
  enabled: boolean,
): Promise<UpdateStateStatusResponse> {
  const response = await apiClient.patch<UpdateStateStatusResponse>(
    `/api/v1/state/${encodeURIComponent(String(id))}/status`,
    { status: enabled },
  );
  return response;
}
