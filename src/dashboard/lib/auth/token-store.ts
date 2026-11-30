import { accessToken, onSessionChange } from '@/lib/draygo-auth';

/** The slice of the dashboard's token store the live socket uses, backed by the website session. */
export const tokenStore = {
  getAccessToken: (): string | null => (typeof window === 'undefined' ? null : accessToken()),
  subscribe: (cb: (message: { type: 'tokens' | 'cleared' }) => void): (() => void) =>
    onSessionChange(() => cb({ type: accessToken() ? 'tokens' : 'cleared' })),
};
