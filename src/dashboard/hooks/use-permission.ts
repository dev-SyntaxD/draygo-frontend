'use client';

/**
 * The website session carries no permission list. The API enforces permissions on every call
 * (a forbidden action returns an error), so UI gates here are open.
 */
export function usePermission(_permission?: string | string[]): boolean {
  return true;
}
