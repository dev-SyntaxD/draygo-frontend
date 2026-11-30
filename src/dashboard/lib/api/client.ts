import type { RequestOptions } from '@/dashboard/lib/types/api.types';
import { API_TIMEOUT } from '@/dashboard/lib/api/config';
import { apiRaw } from '@/lib/draygo-auth';

/** One field-level problem from the API error envelope. */
export interface ApiFieldError {
  field?: string;
  message: string;
}

/**
 * The API error envelope:
 * `{ success:false, statusCode, code, message, errors?:[{field,message}], requestId, path, timestamp }`
 */
export interface ApiErrorEnvelope {
  success: false;
  statusCode: number;
  code: string;
  message: string;
  errors?: ApiFieldError[];
  requestId?: string;
  path?: string;
  timestamp?: string;
}

export function isApiErrorEnvelope(value: unknown): value is ApiErrorEnvelope {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { success?: unknown }).success === false &&
    typeof (value as { message?: unknown }).message === 'string'
  );
}

/**
 * Error thrown for every non-2xx API response.
 * `code` is the stable machine-readable code; `fieldErrors` maps a dotted field path to its
 * first message, ready for a form (see `applyServerFieldErrors`).
 */
export class ApiError extends Error {
  public readonly timestamp: number;
  public readonly code: string;
  public readonly errors: ApiFieldError[];
  public readonly fieldErrors: Record<string, string>;
  public readonly requestId?: string;

  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
    this.timestamp = Date.now();
    const envelope = isApiErrorEnvelope(details) ? details : null;
    this.code = envelope?.code ?? defaultCodeForStatus(statusCode);
    this.errors = Array.isArray(envelope?.errors) ? envelope.errors : [];
    this.requestId = envelope?.requestId;
    this.fieldErrors = {};
    for (const item of this.errors) {
      if (item?.field && !(item.field in this.fieldErrors)) {
        this.fieldErrors[item.field] = item.message;
      }
    }
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  get hasFieldErrors(): boolean {
    return Object.keys(this.fieldErrors).length > 0;
  }

  toJSON() {
    return {
      name: this.name,
      statusCode: this.statusCode,
      code: this.code,
      message: this.message,
      errors: this.errors,
      requestId: this.requestId,
      timestamp: this.timestamp,
    };
  }
}

function defaultCodeForStatus(status: number): string {
  if (status === 400) return 'BAD_REQUEST';
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  if (status === 429) return 'RATE_LIMITED';
  if (status === 503) return 'SERVICE_UNAVAILABLE';
  return status >= 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST';
}

/**
 * Custom error for network/timeout errors
 */
export class NetworkError extends Error {
  public readonly timestamp: number;

  constructor(
    message: string,
    public readonly isTimeout: boolean = false,
    public readonly isOnline: boolean = typeof navigator !== 'undefined'
      ? navigator.onLine
      : true,
  ) {
    super(message);
    this.name = 'NetworkError';
    this.timestamp = Date.now();
    Object.setPrototypeOf(this, NetworkError.prototype);
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      isTimeout: this.isTimeout,
      isOnline: this.isOnline,
      timestamp: this.timestamp,
    };
  }
}

/** `/api/v1/x` -> `/x` (the website's session client already targets the API's /api/v1 root). */
function toApiPath(path: string, params?: RequestOptions['params']): string {
  const p = path.replace(/^\/api\/v1/, '');
  const qs = new URLSearchParams();
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') qs.set(key, String(value));
    }
  }
  const q = qs.toString();
  return `${p.startsWith('/') ? p : `/${p}`}${q ? `?${q}` : ''}`;
}

/**
 * Sends a request with the website session (bearer token; one refresh + retry on a 401, signed
 * out if it is still 401), with the dashboard client's timeout and error behaviour.
 */
async function sendWithRefresh(
  method: string,
  path: string,
  init: { body?: BodyInit; headers: Record<string, string> },
  opts?: RequestOptions,
): Promise<Response> {
  const abortController = new AbortController();
  const timeoutId = setTimeout(() => abortController.abort(), opts?.timeout ?? API_TIMEOUT.NORMAL);
  const signal = opts?.signal || abortController.signal;
  try {
    return await apiRaw(toApiPath(path, opts?.params), {
      method,
      headers: init.headers,
      body: init.body,
      signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new NetworkError('Request timeout. Please try again.', true);
    }
    throw new NetworkError('Network error. Please check your connection.', false);
  } finally {
    clearTimeout(timeoutId);
  }
}

async function parseBody(response: Response): Promise<unknown> {
  if (response.status === 204) return null;
  const contentType = response.headers.get('content-type') ?? '';
  const text = await response.text();
  if (!text) return null;
  if (contentType.includes('json')) {
    try {
      return JSON.parse(text);
    } catch {
      throw new ApiError(response.status, 'Failed to parse server response');
    }
  }
  return text;
}

function toApiError(response: Response, data: unknown): ApiError {
  let message = response.statusText || 'Request failed';
  if (isApiErrorEnvelope(data)) {
    message = data.message;
  } else if (typeof data === 'object' && data !== null && 'message' in data) {
    const raw = (data as { message?: unknown }).message;
    message = Array.isArray(raw) ? raw.join(', ') : String(raw);
  } else if (typeof data === 'string' && data.length < 300) {
    message = data;
  }
  return new ApiError(response.status, message, data);
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  opts?: RequestOptions,
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...opts?.headers,
  };
  let payload: BodyInit | undefined;
  if (typeof FormData !== 'undefined' && body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const response = await sendWithRefresh(
    method,
    path,
    { body: payload, headers },
    opts,
  );
  const data = await parseBody(response);

  if (!response.ok) {
    const error = toApiError(response, data);
    if (process.env.NODE_ENV === 'development') {
      console.warn(`[API] ${method} ${path} -> ${response.status} ${error.code}`, {
        requestId: error.requestId,
      });
    }
    throw error;
  }

  return data as T;
}

/**
 * Downloads a binary response with the bearer token (for authenticated file links such as
 * job documents). Refreshes the session once on 401 like `request`.
 */
async function requestBlob(
  method: 'GET' | 'POST',
  path: string,
  body?: unknown,
  opts?: RequestOptions,
): Promise<Blob> {
  const headers: Record<string, string> = { ...opts?.headers };
  let payload: BodyInit | undefined;
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const response = await sendWithRefresh(
    method,
    path,
    { body: payload, headers },
    opts,
  );
  if (!response.ok) {
    const data = await parseBody(response).catch(() => null);
    throw toApiError(response, data);
  }
  return response.blob();
}

/**
 * Type guards for error detection
 */
export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function isNetworkError(error: unknown): error is NetworkError {
  return error instanceof NetworkError;
}

export function isTimeoutError(error: unknown): boolean {
  return error instanceof NetworkError && error.isTimeout;
}

export function isClientError(error: unknown): boolean {
  return isApiError(error) && error.statusCode >= 400 && error.statusCode < 500;
}

export function isServerError(error: unknown): boolean {
  return isApiError(error) && error.statusCode >= 500;
}

export function isRetryableError(error: unknown): boolean {
  if (isNetworkError(error)) {
    return true;
  }
  if (isApiError(error)) {
    // 503 means "not configured yet" (payments); retrying will not help.
    const retryableStatuses = [408, 429, 500, 502, 504];
    return retryableStatuses.includes(error.statusCode);
  }
  return false;
}

export const apiClient = {
  get: <T>(path: string, opts?: RequestOptions) =>
    request<T>('GET', path, undefined, opts),
  post: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    request<T>('POST', path, body, opts),
  put: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    request<T>('PUT', path, body, opts),
  patch: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    request<T>('PATCH', path, body, opts),
  delete: <T>(path: string, opts?: RequestOptions) =>
    request<T>('DELETE', path, undefined, opts),
  /** POST that returns a file (e.g. PDF export). */
  postBlob: (path: string, body?: unknown, opts?: RequestOptions) =>
    requestBlob('POST', path, body, opts),
  /** Authenticated GET download (job documents, CSV exports). */
  getBlob: (path: string, opts?: RequestOptions) =>
    requestBlob('GET', path, undefined, opts),
};
