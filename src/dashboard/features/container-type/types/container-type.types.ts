import type { ApiResponse } from '@/dashboard/types/shared-types';

export interface ContainerType {
  id: string;
  name: string;
  size: string | null;
  capacity: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateContainerTypeInput {
  name: string;
  size?: string;
  capacity?: number;
}

export interface UpdateContainerTypeInput {
  name?: string;
  size?: string;
  capacity?: number;
}

export type ContainerTypeResponse = ApiResponse<ContainerType>;

export type ContainerTypesListResponse = ApiResponse<{
  data: ContainerType[];
  nextCursor: string | null;
  prevCursor: string | null;
  hasMore: boolean;
  total: number;
}>;
