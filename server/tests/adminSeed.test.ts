import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import bcrypt from 'bcryptjs';
import { initDatabase, execute } from '../src/config/database';
import { runSeeds } from '../src/database/seed';
import { authService } from '../src/services/authService';
import { userRepository } from '../src/repositories/userRepository';

const originalAdminEmail = process.env.ADMIN_EMAIL;
const originalAdminPassword = process.env.ADMIN_PASSWORD;

function restoreAdminEnv() {
  if (originalAdminEmail === undefined) delete process.env.ADMIN_EMAIL;
  else process.env.ADMIN_EMAIL = originalAdminEmail;

  if (originalAdminPassword === undefined) delete process.env.ADMIN_PASSWORD;
  else process.env.ADMIN_PASSWORD = originalAdminPassword;
}

describe('Administrator seeding', () => {
  beforeAll(async () => {
    delete process.env.ADMIN_EMAIL;
    delete process.env.ADMIN_PASSWORD;
    await initDatabase();
    execute("DELETE FROM users WHERE lower(email) IN ('ops-admin@example.com', 'collision@example.com')");
    await runSeeds();
  });

  afterAll(restoreAdminEnv);

  it('creates the built-in demo administrator with a bcrypt-compatible hash', () => {
    const user = userRepository.findByEmail('admin@expensemate.com');

    expect(user?.role).toBe('admin');
    expect(user && bcrypt.compareSync('Admin@123', user.password_hash)).toBe(true);
  });

  it('creates and authenticates the deployment-configured administrator', async () => {
    process.env.ADMIN_EMAIL = 'ops-admin@example.com';
    process.env.ADMIN_PASSWORD = 'OpsAdmin123';
    await runSeeds();

    const login = await authService.login({
      email: 'ops-admin@example.com',
      password: 'OpsAdmin123',
      role: 'admin',
    });

    expect(login.user.email).toBe('ops-admin@example.com');
    expect(login.user.role).toBe('admin');
    expect(login.token).toBeTruthy();
  });

  it('does not reset an existing password when initialization runs again', async () => {
    process.env.ADMIN_EMAIL = 'ops-admin@example.com';
    process.env.ADMIN_PASSWORD = 'OpsAdmin123';
    await runSeeds();

    const user = userRepository.findByEmail('ops-admin@example.com')!;
    userRepository.update(user.id, {
      password_hash: bcrypt.hashSync('ChangedPass123', bcrypt.genSaltSync(10)),
    });

    await runSeeds();

    const login = await authService.login({
      email: 'ops-admin@example.com',
      password: 'ChangedPass123',
      role: 'admin',
    });
    expect(login.user.role).toBe('admin');

    await expect(
      authService.login({ email: 'ops-admin@example.com', password: 'OpsAdmin123' })
    ).rejects.toThrow('Invalid email or password');

    restoreAdminEnv();
  });

  it('never grants admin from an email match alone', async () => {
    const email = 'collision@example.com';
    await authService.register({ name: 'Collision User', email, password: 'UserPass123' });

    process.env.ADMIN_EMAIL = email;
    process.env.ADMIN_PASSWORD = 'DifferentPass123';
    await runSeeds();

    expect(userRepository.findByEmail(email)?.role).toBe('user');
    await expect(
      authService.login({ email, password: 'DifferentPass123', role: 'admin' })
    ).rejects.toThrow('Invalid email or password');

    process.env.ADMIN_PASSWORD = 'UserPass123';
    await runSeeds();

    const login = await authService.login({ email, password: 'UserPass123', role: 'admin' });
    expect(login.user.role).toBe('admin');

    restoreAdminEnv();
  });
});
