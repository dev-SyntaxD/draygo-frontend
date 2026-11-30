import { apiClient } from '@/dashboard/lib/api/client';

export interface CreditBalance {
  balanceCredits: number;
  dollarValue: number;
}

export interface CreditHistoryItem {
  id: string;
  type: string;
  credits: number;
  balanceAfter: number;
  serviceCode: string | null;
  description: string | null;
  createdAt: string;
}

/** A credit pack as returned by GET /credits/packs (active) and /credits/packs/all (admin). */
export interface CreditPack {
  id: string;
  code: string;
  name: string;
  description: string | null;
  credits: number;
  bonusCredits: number;
  totalCredits: number;
  priceCents: number;
  price: number;
  currency: string;
  isActive: boolean;
  sortOrder: number;
}

export interface CreditPurchaseResult {
  purchase: { id: string; status: string; [key: string]: unknown };
  checkout: {
    checkoutUrl?: string | null;
    clientSecret?: string | null;
    expiresAt?: string | null;
  };
}

interface Envelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export const creditsApi = {
  getBalance: async (): Promise<CreditBalance> => {
    const response = await apiClient.get<Envelope<CreditBalance>>(
      '/api/v1/credits/balance',
    );
    return response.data;
  },

  getHistory: async (): Promise<CreditHistoryItem[]> => {
    const response = await apiClient.get<Envelope<CreditHistoryItem[]>>(
      '/api/v1/credits/history',
    );
    return response.data ?? [];
  },

  /** Active packs a user can buy (public endpoint). */
  getPacks: async (): Promise<CreditPack[]> => {
    const response = await apiClient.get<Envelope<CreditPack[]>>(
      '/api/v1/credits/packs',
    );
    return response.data ?? [];
  },

  /**
   * Starts a pack purchase: `{ packId }` (the server prices it). Returns a pending purchase
   * and a checkout session. Answers 503 until payments are configured.
   * The idempotency key makes a double click create one purchase, not two.
   */
  purchase: async (
    packId: string,
    idempotencyKey: string,
  ): Promise<CreditPurchaseResult> => {
    const response = await apiClient.post<Envelope<CreditPurchaseResult>>(
      '/api/v1/credits/purchase',
      { packId },
      { headers: { 'Idempotency-Key': idempotencyKey } },
    );
    return response.data;
  },
};
