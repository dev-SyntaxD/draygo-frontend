'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/dashboard/lib/api/client';
import type { QuotesQueryResponse, Quote } from '../types';

interface GetQuotesParams {
  search?: string;
  sortBy?: string;
  sortOrder?: string;
  cursor?: string | null;
  limit?: number;
  shipmentType?: string;
  status?: string;
}

export const QUERY_KEYS = {
  all: ['quotes'] as const,
  list: () => [...QUERY_KEYS.all, 'list'] as const,
  listWithParams: (params?: GetQuotesParams) => [...QUERY_KEYS.list(), params] as const,
  detail: () => [...QUERY_KEYS.all, 'detail'] as const,
  detailById: (id: string) => [...QUERY_KEYS.detail(), id] as const,
};

/** `GET /quotes` sorts by these columns only (others are a 400). */
const QUOTE_SORT_FIELDS = ['quoteNumber', 'estimatedTotal', 'createdAt', 'updatedAt'];

async function getQuotes(params: GetQuotesParams): Promise<QuotesQueryResponse> {
  const sortBy = params.sortBy === 'quotedAmount' ? 'estimatedTotal' : params.sortBy;
  return apiClient.get<QuotesQueryResponse>('/api/v1/quotes', {
    params: {
      search: params.search || undefined,
      sortBy: sortBy && QUOTE_SORT_FIELDS.includes(sortBy) ? sortBy : undefined,
      sortOrder: params.sortOrder,
      cursor: params.cursor || undefined,
      limit: params.limit ? Math.min(params.limit, 100) : undefined,
      shipmentType: params.shipmentType || undefined,
      status: params.status || undefined,
    },
  });
}

export function useQuotesQuery(params: GetQuotesParams) {
  return useQuery({
    queryKey: QUERY_KEYS.listWithParams(params),
    queryFn: () => getQuotes(params),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

export function useQuoteById(quoteId: string) {
  return useQuery({
    queryKey: QUERY_KEYS.detailById(quoteId),
    queryFn: async () => {
      const response = await apiClient.get<{ success: boolean; data: Quote }>(
        `/api/v1/quotes/${quoteId}`,
      );
      return response.data;
    },
    enabled: !!quoteId,
  });
}
