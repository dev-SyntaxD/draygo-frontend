import { DRAYGO_API_URL } from "@/lib/load-board-api";

// Public GET /plan (PlanListItem in the API). Plans are managed by admins in the dashboard,
// so the site always shows what's actually on sale.
export type ApiPlan = {
  id: string;
  name: string;
  price: number;
  billingCycle: string;
  trialDays: number;
  description: string | null;
  features: string[];
  serviceItems: { id: number; name: string }[];
  creditCoverage: string[];
  userRoleIds: number[];
  badge: string | null;
  badgeStatus: boolean;
  status: boolean;
  isFeatured: boolean;
  isFree: boolean;
  ctaLabel: string | null;
  ctaSubtitle: string | null;
};

// Role ids from GET /roles/registrable.
export const PLAN_ROLE_IDS = { shipper: 3, broker: 5, driver: 6, carrier: 9 } as const;

export async function fetchPlans(signal?: AbortSignal): Promise<ApiPlan[]> {
  const res = await fetch(`${DRAYGO_API_URL}/plan?limit=100`, { signal, headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Plans request failed (${res.status})`);
  const body = await res.json();
  const list: ApiPlan[] = body?.data?.data ?? [];
  return list.filter((p) => p.status !== false);
}

export const cycleLabel = (c: string) => ({ MONTHLY: "/mo", YEARLY: "/yr", ANNUAL: "/yr", WEEKLY: "/wk" } as Record<string, string>)[c?.toUpperCase()] ?? "";
