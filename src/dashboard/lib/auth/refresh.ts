import { refreshSession } from '@/lib/draygo-auth';

export async function refreshAccessToken(_usedToken?: string | null): Promise<void> {
  if (!(await refreshSession())) throw new Error('Session expired');
}
