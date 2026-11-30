import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { creditsApi } from './credits.api';

export const creditKeys = {
  balance: ['credits', 'balance'] as const,
  packs: ['credits', 'packs'] as const,
};

export function useCreditBalanceQuery(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: creditKeys.balance,
    queryFn: () => creditsApi.getBalance(),
    staleTime: 15 * 1000,
    enabled: options?.enabled ?? true,
  });
}

export function useCreditPacksQuery(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: creditKeys.packs,
    queryFn: () => creditsApi.getPacks(),
    staleTime: 5 * 60 * 1000,
    enabled: options?.enabled ?? true,
  });
}

function newIdempotencyKey(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function usePurchaseCreditsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (packId: string) => creditsApi.purchase(packId, newIdempotencyKey()),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: creditKeys.balance });
      // Paid checkout: hand over to the payment provider's page.
      const url = result.checkout?.checkoutUrl;
      if (url && typeof window !== 'undefined') {
        window.location.assign(url);
      }
    },
  });
}
