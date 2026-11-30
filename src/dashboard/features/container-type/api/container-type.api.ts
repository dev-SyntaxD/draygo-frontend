import { apiClient } from '@/dashboard/lib/api/client';
import type {
  ContainerTypeResponse,
  ContainerTypesListResponse,
  CreateContainerTypeInput,
  UpdateContainerTypeInput,
} from '../types/container-type.types';

export async function fetchContainerTypes(
  params?: Record<string, string | number | undefined>,
): Promise<ContainerTypesListResponse> {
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
  if (params?.search) {
    queryParams.search = params.search;
  }

  const response = await apiClient.get<ContainerTypesListResponse>(
    '/api/v1/container-type',
    {
      params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
    },
  );

  return response as unknown as ContainerTypesListResponse;
}

export async function fetchContainerType(id: string): Promise<ContainerTypeResponse> {
  const response = await apiClient.get<ContainerTypeResponse>(
    `/api/v1/container-type/${encodeURIComponent(id)}`,
  );
  return response as unknown as ContainerTypeResponse;
}

export async function createContainerType(
  input: CreateContainerTypeInput,
): Promise<ContainerTypeResponse> {
  const response = await apiClient.post<ContainerTypeResponse>(
    '/api/v1/container-type',
    input,
  );
  return response as unknown as ContainerTypeResponse;
}

export async function updateContainerType(
  id: string,
  input: UpdateContainerTypeInput,
): Promise<ContainerTypeResponse> {
  const response = await apiClient.patch<ContainerTypeResponse>(
    `/api/v1/container-type/${encodeURIComponent(id)}`,
    input,
  );
  return response as unknown as ContainerTypeResponse;
}

export async function deleteContainerType(id: string): Promise<ContainerTypeResponse> {
  const response = await apiClient.delete<ContainerTypeResponse>(
    `/api/v1/container-type/${encodeURIComponent(id)}`,
  );
  return response as unknown as ContainerTypeResponse;
}
