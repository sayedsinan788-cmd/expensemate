import bcrypt from 'bcryptjs';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import crypto from 'crypto';
import { initDatabase, closeDatabase, query, execute } from '../src/config/database';
import { runMigrations } from '../src/database/migrate';
import { runSeeds } from '../src/database/seed';
import { authService, resolveResetBaseUrl } from '../src/services/authService';
import { userRepository } from '../src/repositories/userRepository';
import { passwordResetRepository } from '../src/repositories/passwordResetRepository';
import { config } from '../src/config';
// Keep the suite hermetic: no SMTP/Ethereal calls, but the reset URL that
// would have been emailed is captured for assertions.
const { sendPasswordResetEmail } = vi.hoisted(() => ({
  sendPasswordResetEmail: vi.fn(async (_params: any) => ({ success: true, messageId: 'test-message' })),
}));

vi.mock('../src/services/emailService', () => ({
  emailService: { sendPasswordResetEmail },
}));

const DEMO_EMAIL = 'demo@expensemate.com';
const DEMO_PASSWORD = 'Demo@123';

function sha256(value: string): string {
  return crypto.createHash('sha256').update(value.trim().toLowerCase()).digest('hex');
}

describe('Password Reset Workflow', () => {
  beforeEach(async () => {
    await initDatabase();
    await runMigrations();
    await runSeeds();
    execute('DELETE FROM password_reset_tokens');
    sendPasswordResetEmail.mockClear();
  });

  afterEach(() => {
    try {
      const salt = bcrypt.genSaltSync(10);
      execute('UPDATE users SET password_hash = ? WHERE email = ?', [bcrypt.hashSync(DEMO_PASSWORD, salt), DEMO_EMAIL]);
    } catch {}
    closeDatabase();
  });

  it('generates a token, verifies it, and resets the password', async () => {
    const result = await authService.forgotPassword(DEMO_EMAIL, 'http://localhost:5173');
    expect(result.message).toContain('reset instructions have been sent');

    const user = userRepository.findByEmail(DEMO_EMAIL)!;
    expect(user).toBeDefined();

    const rawToken = result.resetToken!;
    expect(rawToken).toMatch(/^[a-f0-9]{64}$/);

    // The token row is keyed by hash, not by the raw token.
    const rows = query<{ token_hash: string; used: number }>(
      'SELECT token_hash, used FROM password_reset_tokens WHERE user_id = ?',
      [user.id]
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].used).toBe(0);
    expect(rows[0].token_hash).toBe(sha256(rawToken));
    expect(passwordResetRepository.findByTokenHash(rawToken)).toBeNull();

    const verification = authService.verifyResetToken(rawToken);
    expect(verification.valid).toBe(true);
    expect(verification.email).toBe(DEMO_EMAIL);

    const resetResult = await authService.resetPassword(rawToken, 'BrandNewSecret@2026');
    expect(resetResult.message).toContain('successfully reset');

    // Old password no longer works, the new one does.
    await expect(authService.login({ email: DEMO_EMAIL, password: DEMO_PASSWORD })).rejects.toThrow();
    const loginResult = await authService.login({ email: DEMO_EMAIL, password: 'BrandNewSecret@2026' });
    expect(loginResult.token).toBeDefined();
    expect(loginResult.user.email).toBe(DEMO_EMAIL);

    // A token can only be used once.
    await expect(authService.resetPassword(rawToken, 'AnotherPass123')).rejects.toThrow(
      /already been used/
    );
  });

  it('never stores the raw reset token', async () => {
    const result = await authService.forgotPassword(DEMO_EMAIL, 'http://localhost:5173');
    const rawToken = result.resetToken!;

    const dump = JSON.stringify(query('SELECT * FROM password_reset_tokens'));
    expect(dump).not.toContain(rawToken);
  });

  it('does not reveal whether an account exists', async () => {
    const known = await authService.forgotPassword(DEMO_EMAIL, 'http://localhost:5173');
    const unknown = await authService.forgotPassword('nobody@expensemate.com', 'http://localhost:5173');

    expect(unknown.message).toBe(known.message);
    expect(unknown.resetToken).toBeUndefined();
    expect(sendPasswordResetEmail).toHaveBeenCalledTimes(1);
  });

  it('emails a reset link that points at an allowlisted origin', async () => {
    await authService.forgotPassword(DEMO_EMAIL, 'http://localhost:5173');

    const call = sendPasswordResetEmail.mock.calls[0][0];
    expect(call.to).toBe(DEMO_EMAIL);
    expect(call.resetUrl.startsWith('http://localhost:5173/')).toBe(true);
    expect(call.resetUrl).toContain('reset_token=');
  });

  it('rejects invalid and expired reset tokens', () => {
    expect(() => authService.verifyResetToken('non-existent-token')).toThrow(
      /Invalid or non-existent/
    );

    const user = userRepository.findByEmail(DEMO_EMAIL)!;
    const expiredToken = 'expired-token-12345';
    const pastDate = new Date(Date.now() - 3600000).toISOString();
    passwordResetRepository.create(user.id, sha256(expiredToken), pastDate);

    expect(() => authService.verifyResetToken(expiredToken)).toThrow(/expired/);
  });

  it('purges expired and spent tokens but keeps valid ones', () => {
    const user = userRepository.findByEmail(DEMO_EMAIL)!;

    execute(
      'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at, used) VALUES (?, ?, ?, 0)',
      [user.id, sha256('valid-token'), new Date(Date.now() + 3600000).toISOString()]
    );
    execute(
      'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at, used) VALUES (?, ?, ?, 0)',
      [user.id, sha256('expired-token'), new Date(Date.now() - 3600000).toISOString()]
    );
    execute(
      'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at, used) VALUES (?, ?, ?, 1)',
      [user.id, sha256('spent-token'), new Date(Date.now() + 3600000).toISOString()]
    );

    const removed = passwordResetRepository.deleteExpired();

    expect(removed).toBe(2);
    const remaining = query<{ token_hash: string }>('SELECT token_hash FROM password_reset_tokens');
    expect(remaining.map((row) => row.token_hash)).toEqual([sha256('valid-token')]);
  });

  it('invalidates previous tokens when a new one is issued', async () => {
    const first = await authService.forgotPassword(DEMO_EMAIL, 'http://localhost:5173');
    const second = await authService.forgotPassword(DEMO_EMAIL, 'http://localhost:5173');

    expect(first.resetToken).not.toBe(second.resetToken);
    expect(() => authService.verifyResetToken(first.resetToken!)).toThrow(/already been used/);
    expect(authService.verifyResetToken(second.resetToken!).valid).toBe(true);
  });
});

describe('Password reset link origin allowlist', () => {
  const originalEnv = config.env;

  afterEach(() => {
    config.env = originalEnv;
  });

  it('accepts configured client origins', () => {
    expect(resolveResetBaseUrl('http://localhost:5173')).toBe('http://localhost:5173');
    expect(resolveResetBaseUrl('http://localhost:5173/')).toBe('http://localhost:5173');
  });

  it('ignores a forged origin from an untrusted host', () => {
    expect(resolveResetBaseUrl('https://attacker.example.com')).toBe(config.clientAppUrl);
    expect(resolveResetBaseUrl('https://attacker.example.com')).not.toContain('attacker');
  });

  it('ignores non-http schemes and malformed values', () => {
    expect(resolveResetBaseUrl('javascript:alert(1)')).toBe(config.clientAppUrl);
    expect(resolveResetBaseUrl('not a url')).toBe(config.clientAppUrl);
    expect(resolveResetBaseUrl(undefined)).toBe(config.clientAppUrl);
  });

  it('allows LAN origins in development only', () => {
    config.env = 'development';
    expect(resolveResetBaseUrl('http://192.168.1.10:5173')).toBe('http://192.168.1.10:5173');

    config.env = 'production';
    expect(resolveResetBaseUrl('http://192.168.1.10:5173')).toBe(config.clientAppUrl);
  });
});
