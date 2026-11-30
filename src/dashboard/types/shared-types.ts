// The two shared API types the ported dashboard code uses (from packages/shared-types).
export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: string[];
  statusCode?: number;
  timestamp?: string;
  path?: string;
  meta?: Record<string, unknown>;
  nextCursor?: string | null;
  prevCursor?: string | null;
  hasMore?: boolean;
  total?: number;
}

export interface PaginationParams {
  cursor?: string | null;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
  terminalTypeId?: number;
}
