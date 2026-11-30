'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/dashboard/lib/api/client';
import { showToast } from '@/dashboard/lib/toast';
import { getErrorMessage } from '@/dashboard/lib/api/error-utils';
import type { CreateQuotePayload } from '../types';
import { QUERY_KEYS } from './quotes.queries';

export function useCreateQuoteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateQuotePayload) => {
      const response = await apiClient.post<{ success: boolean; data: unknown }>(
        '/api/v1/quotes',
        payload,
      );
      return response;
    },
    onSuccess: () => {
      // Invalidate quotes list to refetch data
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.all });
    },
  });
}

/** `PATCH /quotes/:id/status`. */
export function useUpdateQuoteStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      id: string;
      status: 'DRAFT' | 'PENDING' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
    }) =>
      apiClient.patch<{ success: boolean; data: unknown }>(
        `/api/v1/quotes/${input.id}/status`,
        { status: input.status },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.all });
      showToast.success('Quote status updated');
    },
    onError: (error) => showToast.error(getErrorMessage(error)),
  });
}

export function useDeleteQuoteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (quoteId: string) => {
      const response = await apiClient.delete<{ success: boolean }>(
        `/api/v1/quotes/${quoteId}`,
      );
      return response;
    },
    onSuccess: () => {
      // Invalidate quotes list to refetch data
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.all });
      showToast.success('Quote deleted');
    },
    onError: (error) => showToast.error(getErrorMessage(error)),
  });
}
