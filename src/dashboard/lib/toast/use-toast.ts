'use client';

import { useCallback } from 'react';
import { showToast } from './toast';

export function useToast() {
  const success = useCallback((message: string, duration?: number) => {
    showToast.success(message, { duration });
  }, []);

  const error = useCallback((message: string, duration?: number) => {
    showToast.error(message, { duration });
  }, []);

  const info = useCallback((message: string, duration?: number) => {
    showToast.info(message, { duration });
  }, []);

  const warning = useCallback((message: string, duration?: number) => {
    showToast.warning(message, { duration });
  }, []);

  const apiError = useCallback((error: unknown, duration?: number) => {
    showToast.apiError(error, { duration });
  }, []);

  const apiSuccess = useCallback((message?: string, duration?: number) => {
    showToast.apiSuccess(message, { duration });
  }, []);

  return {
    success,
    error,
    info,
    warning,
    apiError,
    apiSuccess,
  };
}
