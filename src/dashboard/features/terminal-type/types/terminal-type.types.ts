import type { ApiResponse } from '@/dashboard/types/shared-types';

export interface TerminalType {
  id: string;
  name: string;
  status: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTerminalTypeInput {
  name: string;
  status?: boolean;
}

export interface UpdateTerminalTypeInput {
  name?: string;
  status?: boolean;
}

export type TerminalTypeResponse = ApiResponse<TerminalType>;

export type TerminalTypesListResponse = ApiResponse<{
  data: TerminalType[];
  nextCursor: string | null;
  prevCursor: string | null;
  hasMore: boolean;
  total: number;
}>;
