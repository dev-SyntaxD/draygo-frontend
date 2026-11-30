/**
 * Comprehensive error utilities for API error handling
 * Provides type guards, error extraction, and user-friendly messages
 */

import {
  ApiError,
  NetworkError,
  isApiError,
  isNetworkError,
  isTimeoutError,
} from './client';
import { ERROR_MESSAGES } from '@/dashboard/constants/app.constants';

/**
 * Extract a user-friendly error message from any error type
 */
export function getErrorMessage(error: unknown): string {
  // Handle ApiError
  if (isApiError(error)) {
    if (error.statusCode === 503 && error.code === 'SERVICE_UNAVAILABLE') {
      return error.message || 'This feature is not available yet.';
    }
    if (error.statusCode === 429) {
      return error.message || getStatusCodeMessage(429);
    }
    const base = error.message || getStatusCodeMessage(error.statusCode);
    const extra = error.errors.length - 1;
    return error.hasFieldErrors && extra > 0 ? `${base} (+${extra} more)` : base;
  }

  // Handle NetworkError
  if (isNetworkError(error)) {
    if (error.isTimeout) {
      return 'Request took too long. Please check your connection and try again.';
    }
    if (!error.isOnline) {
      return 'No internet connection. Please check your network.';
    }
    return error.message || ERROR_MESSAGES.NETWORK;
  }

  // Handle standard Error objects
  if (error instanceof Error) {
    if (error.name === 'AbortError') {
      return 'Request was cancelled. Please try again.';
    }
    return error.message || ERROR_MESSAGES.SERVER_ERROR;
  }

  // Handle string errors
  if (typeof error === 'string') {
    return error || ERROR_MESSAGES.SERVER_ERROR;
  }

  // Unknown error type
  return ERROR_MESSAGES.SERVER_ERROR;
}

/**
 * Get HTTP status code specific message
 */
export function getStatusCodeMessage(statusCode: number): string {
  switch (statusCode) {
    case 400:
      return ERROR_MESSAGES.VALIDATION_ERROR;
    case 401:
      return ERROR_MESSAGES.UNAUTHORIZED;
    case 403:
      return ERROR_MESSAGES.FORBIDDEN;
    case 404:
      return 'The requested resource was not found.';
    case 408:
      return 'Request timeout. Please try again.';
    case 409:
      return 'Conflict with existing data. Please check and try again.';
    case 429:
      return 'Too many requests. Please wait a moment and try again.';
    case 500:
    case 502:
    case 503:
    case 504:
      return ERROR_MESSAGES.SERVER_ERROR;
    default:
      if (statusCode >= 500) {
        return `Server error (${statusCode}). Please try again later.`;
      }
      if (statusCode >= 400) {
        return `Request error (${statusCode}). Please check and try again.`;
      }
      return 'An error occurred. Please try again.';
  }
}

/**
 * Extract error details from an error for logging/debugging
 */
export function getErrorDetails(error: unknown) {
  const details: Record<string, unknown> = {
    type: 'unknown',
    message: getErrorMessage(error),
    timestamp: new Date().toISOString(),
  };

  if (isApiError(error)) {
    details.type = 'ApiError';
    details.statusCode = error.statusCode;
    details.details = error.details;
    details.timestamp = error.timestamp;
  } else if (isNetworkError(error)) {
    details.type = 'NetworkError';
    details.isTimeout = error.isTimeout;
    details.isOnline = error.isOnline;
    details.timestamp = error.timestamp;
  } else if (error instanceof Error) {
    details.type = 'Error';
    details.name = error.name;
    details.stack = error.stack;
  }

  return details;
}

/**
 * Determine if an error is a client error (4xx status codes)
 */
export function isClientError(error: unknown): boolean {
  return isApiError(error) && error.statusCode >= 400 && error.statusCode < 500;
}

/**
 * Determine if an error is a server error (5xx status codes)
 */
export function isServerError(error: unknown): boolean {
  return isApiError(error) && error.statusCode >= 500;
}

/**
 * Determine if an error is unauthorized (401)
 */
export function isUnauthorizedError(error: unknown): boolean {
  return isApiError(error) && error.statusCode === 401;
}

/**
 * Determine if an error is forbidden (403)
 */
export function isForbiddenError(error: unknown): boolean {
  return isApiError(error) && error.statusCode === 403;
}

/**
 * Determine if an error is not found (404)
 */
export function isNotFoundError(error: unknown): boolean {
  return isApiError(error) && error.statusCode === 404;
}

/**
 * Determine if an error is a validation error (400)
 */
export function isValidationError(error: unknown): boolean {
  return isApiError(error) && error.statusCode === 400;
}

/**
 * Determine if an error is a conflict (409)
 */
export function isConflictError(error: unknown): boolean {
  return isApiError(error) && error.statusCode === 409;
}

/**
 * Determine if an error is rate limited (429)
 */
export function isRateLimitError(error: unknown): boolean {
  return isApiError(error) && error.statusCode === 429;
}

/**
 * Determine if an error should trigger a retry
 */
export function isRetryableError(error: unknown): boolean {
  // Network errors are retryable
  if (isNetworkError(error)) {
    return true;
  }

  // Only retry on specific server errors and status codes
  if (isApiError(error)) {
    const retryableStatuses = [408, 429, 500, 502, 503, 504];
    return retryableStatuses.includes(error.statusCode);
  }

  return false;
}

/**
 * Type for structured API error response
 */
export interface StructuredError {
  message: string;
  type: 'api' | 'network' | 'timeout' | 'client' | 'server' | 'unknown';
  statusCode?: number;
  details?: unknown;
  timestamp?: number;
  isRetryable: boolean;
}

/**
 * Normalize any error into a structured format
 */
export function normalizeError(error: unknown): StructuredError {
  const message = getErrorMessage(error);
  const isRetryable_ = isRetryableError(error);

  if (isApiError(error)) {
    return {
      message,
      type: error.statusCode >= 500 ? 'server' : 'client',
      statusCode: error.statusCode,
      details: error.details,
      timestamp: (error as ApiError).timestamp,
      isRetryable: isRetryable_,
    };
  }

  if (isTimeoutError(error)) {
    return {
      message,
      type: 'timeout',
      isRetryable: true,
      timestamp: (error as NetworkError).timestamp,
    };
  }

  if (isNetworkError(error)) {
    return {
      message,
      type: 'network',
      isRetryable: true,
      timestamp: (error as NetworkError).timestamp,
    };
  }

  return {
    message,
    type: 'unknown',
    isRetryable: false,
  };
}
