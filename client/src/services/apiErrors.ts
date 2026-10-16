/**
 * Typed error classes used across the API + sync layers so callers can
 * distinguish "the server said no" from "the network is down".
 */

export class ApiError extends Error {
  code: string;
  status: number;
  details?: any;

  constructor(message: string, code: string, status: number, details?: any) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

/** Raised when a request cannot reach the server (offline / DNS / CORS). */
export class OfflineError extends Error {
  constructor(message = 'You appear to be offline.') {
    super(message);
    this.name = 'OfflineError';
  }
}

/** True for genuine connectivity failures as opposed to HTTP error responses. */
export function isNetworkError(err: unknown): boolean {
  if (err instanceof OfflineError) return true;
  if (err instanceof ApiError) return false;
  // fetch() rejects with a TypeError on network failure.
  return err instanceof TypeError || (typeof navigator !== 'undefined' && !navigator.onLine);
}

/** True for 4xx responses (client/permanent errors) that shouldn't be retried. */
export function isPermanentHttpError(err: unknown): boolean {
  return err instanceof ApiError && err.status >= 400 && err.status < 500;
}

export function toApiError(status: number, body: any): ApiError {
  const message = body?.error?.message || `Request failed with status ${status}`;
  const code = body?.error?.code || 'API_ERROR';
  const details = body?.error?.details;
  return new ApiError(message, code, status, details);
}
