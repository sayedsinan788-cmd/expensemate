import { describe, it, expect, beforeAll } from 'vitest';
import { initDatabase } from '../src/config/database';
import { runSeeds } from '../src/database/seed';
import { authService } from '../src/services/authService';
import { userRepository } from '../repositories/userRepository';
import { requireAdmin } from '../src/middleware/auth';

describe('Auth & Signup Experience Tests', () => {
  beforeAll(async () => {
    await initDatabase();
    await runSeeds();
  });

  it('rejects registration with missing name, email, or password', async () => {
    await expect(
      authService.register({
        name: '',
        email: 'invalid@example.com',
        password: 'password123',
      })
    ).rejects.toThrow('Name, email, and password are required');

    await expect(
      authService.register({
        name: 'Test',
        email: '',
        password: 'password123',
      })
    ).rejects.toThrow('Name, email, and password are required');
  });

  it('rejects registration with short password (< 6 chars)', async () => {
    await expect(
      authService.register({
        name: 'Test User',
        email: 'shortpass@example.com',
        password: '123',
      })
    ).rejects.toThrow('Password must be at least 6 characters');
  });

  it('successfully creates an account and assigns user role (not admin)', async () => {
    const testEmail = `newuser_${Date.now()}@example.com`;
    const result = await authService.register({
      name: 'New Registered User',
      email: testEmail,
      password: 'securePassword123',
      currency: '₹',
    });

    expect(result.user.email).toBe(testEmail.toLowerCase());
    expect(result.user.role).toBe('user');
    expect(result.token).toBeDefined();
    // @ts-ignore
    expect(result.user.password_hash).toBeUndefined(); // never expose password_hash
  });

  it('rejects duplicate account registration with conflict error', async () => {
    const email = 'duplicate_test@example.com';

    // First signup
    await authService.register({
      name: 'First User',
      email,
      password: 'password123',
    });

    // Duplicate signup attempt
    await expect(
      authService.register({
        name: 'Second User',
        email,
        password: 'differentPassword123',
      })
    ).rejects.toThrow('An account with this email address already exists');
  });

  it('authenticates user demo and returns user role and synthetic data', async () => {
    const result = await authService.login({
      email: 'demo@expensemate.com',
      password: 'Demo@123',
    });

    expect(result.user.role).toBe('user');
    expect(result.user.email).toBe('demo@expensemate.com');
    expect(result.token).toBeDefined();
  });

  it('authenticates admin demo and returns admin role', async () => {
    const result = await authService.login({
      email: 'admin@expensemate.com',
      password: 'Admin@123',
    });

    expect(result.user.role).toBe('admin');
    expect(result.user.email).toBe('admin@expensemate.com');
    expect(result.token).toBeDefined();
  });

  it('rejects login with invalid credentials', async () => {
    await expect(
      authService.login({
        email: 'demo@expensemate.com',
        password: 'WrongPassword999',
      })
    ).rejects.toThrow('Invalid email or password');

    await expect(
      authService.login({
        email: 'nonexistent@expensemate.com',
        password: 'AnyPassword123',
      })
    ).rejects.toThrow('Invalid email or password');
  });

  it('middleware requireAdmin blocks non-admin users (403 Forbidden)', () => {
    let statusSent = 0;
    let jsonSent: any = null;
    let nextCalled = false;

    const mockReq: any = {
      user: {
        id: 1,
        email: 'user@example.com',
        name: 'Normal User',
        role: 'user',
        currency: '₹',
      },
    };

    const mockRes: any = {
      status(s: number) {
        statusSent = s;
        return this;
      },
      json(data: any) {
        jsonSent = data;
        return this;
      },
    };

    const mockNext = () => {
      nextCalled = true;
    };

    requireAdmin(mockReq, mockRes, mockNext);

    expect(nextCalled).toBe(false);
    expect(statusSent).toBe(403);
    expect(jsonSent.error.code).toBe('FORBIDDEN');
  });

  it('middleware requireAdmin allows admin users', () => {
    let nextCalled = false;

    const mockReq: any = {
      user: {
        id: 99,
        email: 'admin@example.com',
        name: 'Admin User',
        role: 'admin',
        currency: '₹',
      },
    };

    const mockRes: any = {};
    const mockNext = () => {
      nextCalled = true;
    };

    requireAdmin(mockReq, mockRes, mockNext);
    expect(nextCalled).toBe(true);
  });
});
