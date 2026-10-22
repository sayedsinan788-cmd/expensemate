import { describe, it, expect, beforeEach } from 'vitest';
import { rateLimit, resetRateLimits } from '../src/middleware/rateLimit';

function createResponse() {
  const res: any = {
    statusCode: 200,
    headers: {} as Record<string, string>,
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(body: any) {
      res.body = body;
      return res;
    },
    setHeader(key: string, value: string) {
      res.headers[key] = value;
    },
  };
  return res;
}

function call(limiter: ReturnType<typeof rateLimit>, ip: string) {
  const req: any = { ip, baseUrl: '/api/v1/auth', path: '/login', headers: {} };
  const res = createResponse();
  let nextCalled = false;
  limiter(req, res, () => {
    nextCalled = true;
  });
  return { res, nextCalled };
}

describe('Rate limiter middleware', () => {
  beforeEach(() => {
    resetRateLimits();
  });

  it('allows requests up to the limit and then returns 429', () => {
    const limiter = rateLimit({ windowMs: 60_000, max: 3 });

    for (let i = 0; i < 3; i += 1) {
      const { nextCalled, res } = call(limiter, '10.0.0.1');
      expect(nextCalled).toBe(true);
      expect(res.statusCode).toBe(200);
    }

    const blocked = call(limiter, '10.0.0.1');
    expect(blocked.nextCalled).toBe(false);
    expect(blocked.res.statusCode).toBe(429);
    expect(blocked.res.body.error.code).toBe('RATE_LIMITED');
    expect(blocked.res.headers['Retry-After']).toBeDefined();
  });

  it('tracks each client independently', () => {
    const limiter = rateLimit({ windowMs: 60_000, max: 1 });

    expect(call(limiter, '10.0.0.1').nextCalled).toBe(true);
    expect(call(limiter, '10.0.0.2').nextCalled).toBe(true);
    expect(call(limiter, '10.0.0.1').res.statusCode).toBe(429);
  });

  it('releases the limit once the window elapses', async () => {
    const limiter = rateLimit({ windowMs: 30, max: 1 });

    expect(call(limiter, '10.0.0.3').nextCalled).toBe(true);
    expect(call(limiter, '10.0.0.3').res.statusCode).toBe(429);

    await new Promise((resolve) => setTimeout(resolve, 60));

    expect(call(limiter, '10.0.0.3').nextCalled).toBe(true);
  });

  it('supports a custom key generator', () => {
    const limiter = rateLimit({
      windowMs: 60_000,
      max: 1,
      keyGenerator: (req) => `user:${req.headers['x-user-id']}`,
    });

    const reqA: any = { ip: '10.0.0.4', baseUrl: '', path: '/chat', headers: { 'x-user-id': 'a' } };
    const reqB: any = { ip: '10.0.0.4', baseUrl: '', path: '/chat', headers: { 'x-user-id': 'b' } };
    const resA = createResponse();
    const resB = createResponse();
    let nextA = false;
    let nextB = false;

    limiter(reqA, resA, () => {
      nextA = true;
    });
    limiter(reqB, resB, () => {
      nextB = true;
    });

    expect(nextA).toBe(true);
    expect(nextB).toBe(true);
  });
});
