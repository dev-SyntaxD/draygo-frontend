export const API_TIMEOUT = {
  SHORT: 5 * 1000,
  NORMAL: 15 * 1000,
  LONG: 30 * 1000,
  VERY_LONG: 60 * 1000,
  EXTENDED: 120 * 1000,
} as const;

import { DRAYGO_API_URL } from '@/lib/load-board-api';

/** The Draygo API root (used for the live-position socket origin). */
export const API_BASE_URL = DRAYGO_API_URL;
