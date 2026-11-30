import { apiClient } from '@/dashboard/lib/api/client';
import type {
  TerminalTypeResponse,
  TerminalTypesListResponse,
  CreateTerminalTypeInput,
  UpdateTerminalTypeInput,
} from '../types/terminal-type.types';

export async function fetchTerminalTypes(params?: {
  cursor?: string;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}): Promise<TerminalTypesListResponse> {
  return apiClient.get('/api/v1/terminal-type', { params });
}

export async function fetchTerminalType(id: string): Promise<TerminalTypeResponse> {
  return apiClient.get(`/api/v1/terminal-type/${id}`);
}

export async function createTerminalType(
  input: CreateTerminalTypeInput,
): Promise<TerminalTypeResponse> {
  return apiClient.post('/api/v1/terminal-type', input);
}

export async function updateTerminalType(
  id: string,
  input: UpdateTerminalTypeInput,
): Promise<TerminalTypeResponse> {
  return apiClient.patch(`/api/v1/terminal-type/${id}`, input);
}

export async function deleteTerminalType(id: string): Promise<TerminalTypeResponse> {
  return apiClient.delete(`/api/v1/terminal-type/${id}`);
}
