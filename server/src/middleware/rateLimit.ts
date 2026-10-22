import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/response';

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export interface RateLimitOptions {
  /** Length of the sliding window in milliseconds. */
  windowMs: number;
  /** Maximum number of requests allowed inside the window. */
  max: number;
  /** Error message returned once the limit is hit. */
  message?: string;
  /** Error code returned once the limit is hit. */
  code?: string;
  /** Overrides how a client is identified. Defaults to the request IP. */
  keyGenerator?: (req: Request) => string;
}

function defaultKeyGenerator(req: Request): string {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  return `${req.baseUrl}${req.path}:${ip}`;
}

/** Removes buckets whose window has elapsed. */
function sweep(now: number): void {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) {
      buckets.delete(key);
    }
  }
}

/**
 * In-memory fixed-window rate limiter.
 *
 * Enough for a single-instance deployment; a multi-instance setup would need
 * a shared store (Redis) to enforce the same limits across instances.
 */
export function rateLimit(options: RateLimitOptions) {
  const { windowMs, max, keyGenerator = defaultKeyGenerator } = options;
  const message = options.message || 'Too many requests. Please wait and try again.';
  const code = options.code || 'RATE_LIMITED';

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = keyGenerator(req);

    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      if (buckets.size > 5000) {
        sweep(now);
      }
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;

    if (bucket.count > max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return sendError(res, code, message, 429);
    }

    next();
  };
}

/** Clears all buckets. Used by tests. */
export function resetRateLimits(): void {
  buckets.clear();
}
