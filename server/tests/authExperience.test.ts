import { describe, it, expect, beforeAll } from 'vitest';
import { initDatabase } from '../src/config/database';
import { runSeeds } from '../src/database/seed';
import { authService } from '../src/services/authService';
import { userRepository } from '../src/repositories/userRepository';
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

  it('rejects registration with a password shorter than 8 characters', async () => {
    await expect(
      authService.register({
        name: 'Test User',
        email: 'shortpass@example.com',
        password: '1234567',
      })
    ).rejects.toThrow('Password must be at least 8 characters');
  });

  it('rejects registration with a password missing a letter or number', async () => {
    await expect(
      authService.register({
        name: 'Test User',
        email: 'lettersonly@example.com',
        password: 'passwordonly',
      })
    ).rejects.toThrow('at least one letter and one number');

    await expect(
      authService.register({
        name: 'Test User',
        email: 'numbersonly@example.com',
        password: '12345678',
      })
    ).rejects.toThrow('at least one letter and one number');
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

  it('only returns a session for the selected account type', async () => {
    const adminLogin = await authService.login({
      email: 'admin@expensemate.com',
      password: 'Admin@123',
      role: 'admin',
    });
    expect(adminLogin.user.role).toBe('admin');

    const userLogin = await authService.login({
      email: 'demo@expensemate.com',
      password: 'Demo@123',
      role: 'user',
    });
    expect(userLogin.user.role).toBe('user');

    await expect(
      authService.login({
        email: 'demo@expensemate.com',
        password: 'Demo@123',
        role: 'admin',
      })
    ).rejects.toThrow('does not have administrator access');

    await expect(
      authService.login({
        email: 'admin@expensemate.com',
        password: 'Admin@123',
        role: 'user',
      })
    ).rejects.toThrow('Select Admin to sign in');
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

  it('middleware requireAdmin blocks stale admin tokens for non-admin accounts', () => {
    const demo = userRepository.findByEmail('demo@expensemate.com');
    expect(demo).not.toBeNull();

    let statusSent = 0;
    let jsonSent: any = null;
    let nextCalled = false;

    const mockReq: any = {
      user: {
        id: demo!.id,
        email: demo!.email,
        name: demo!.name,
        role: 'admin',
        currency: demo!.currency,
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

  it('middleware requireAdmin allows current admin accounts', () => {
    const admin = userRepository.findByEmail('admin@expensemate.com');
    expect(admin).not.toBeNull();

    let nextCalled = false;

    const mockReq: any = {
      user: {
        id: admin!.id,
        email: admin!.email,
        name: admin!.name,
        role: 'admin',
        currency: admin!.currency,
      },
    };

    const mockRes: any = {
      status() {
        return this;
      },
      json() {
        return this;
      },
    };
    const mockNext = () => {
      nextCalled = true;
    };

    requireAdmin(mockReq, mockRes, mockNext);
    expect(nextCalled).toBe(true);
  });

  it('middleware requireAdmin blocks deleted accounts with valid admin tokens', () => {
    let statusSent = 0;
    let nextCalled = false;

    const mockReq: any = {
      user: {
        id: 999999,
        email: 'deleted@example.com',
        name: 'Deleted Admin',
        role: 'admin',
        currency: '₹',
      },
    };

    const mockRes: any = {
      status(s: number) {
        statusSent = s;
        return this;
      },
      json() {
        return this;
      },
    };

    const mockNext = () => {
      nextCalled = true;
    };

    requireAdmin(mockReq, mockRes, mockNext);

    expect(nextCalled).toBe(false);
    expect(statusSent).toBe(403);
  });
});
