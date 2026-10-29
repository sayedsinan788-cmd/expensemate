import { describe, it, expect, beforeAll } from 'vitest';
import { initDatabase, queryOne } from '../src/config/database';
import { runSeeds } from '../src/database/seed';
import { adminController } from '../src/controllers/adminController';
import { userRepository } from '../src/repositories/userRepository';
import { categoryRepository } from '../src/repositories/categoryRepository';

function mockResponse() {
  const res: any = {
    statusCode: 200,
    headers: {},
    body: null,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: any) {
      this.body = payload;
      return this;
    },
    setHeader(name: string, value: any) {
      this.headers[name] = value;
      return this;
    },
    send(payload: any) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe('Admin Interface Backend & Security Tests', () => {
  let adminUser: any;
  let regularUser: any;

  beforeAll(async () => {
    await initDatabase();
    await runSeeds();

    // Ensure we have an admin and a regular user
    adminUser = queryOne<any>("SELECT * FROM users WHERE role = 'admin' LIMIT 1");
    if (!adminUser) {
      const created = userRepository.create({
        name: 'Super Admin',
        email: 'superadmin@example.com',
        password_hash: 'hash',
        role: 'admin',
        currency: '₹',
      });
      adminUser = created;
    }

    regularUser = queryOne<any>("SELECT * FROM users WHERE role = 'user' LIMIT 1");
    if (!regularUser) {
      const created = userRepository.create({
        name: 'Regular Tester',
        email: 'tester@example.com',
        password_hash: 'hash',
        role: 'user',
        currency: '₹',
      });
      regularUser = created;
    }
  });

  describe('Overview API', () => {
    it('returns genuine counts and recent user registrations from the database', () => {
      const req: any = { user: adminUser };
      const res = mockResponse();

      adminController.getOverview(req, res);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);

      const { totals, recentUsers, system } = res.body.data;
      expect(typeof totals.totalUsers).toBe('number');
      expect(totals.totalUsers).toBeGreaterThanOrEqual(1);
      expect(typeof totals.totalTransactions).toBe('number');
      expect(typeof totals.admins).toBe('number');
      expect(totals.admins).toBeGreaterThanOrEqual(1);

      expect(Array.isArray(recentUsers)).toBe(true);
      expect(recentUsers.length).toBeGreaterThanOrEqual(1);
      const firstRecent = recentUsers[0];
      expect(firstRecent).toHaveProperty('name');
      expect(firstRecent).toHaveProperty('role');
      expect(firstRecent).toHaveProperty('created_at');
      expect(firstRecent).not.toHaveProperty('password_hash');

      expect(system).toHaveProperty('nodeVersion');
      expect(system).toHaveProperty('uptimeSeconds');
      expect(typeof system.uptimeSeconds).toBe('number');
    });
  });

  describe('System Health API', () => {
    it('reports genuine backend, database, and AI status without secrets', () => {
      const req: any = { user: adminUser };
      const res = mockResponse();

      adminController.getSystemHealth(req, res);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);

      const { backend, database, ai } = res.body.data;
      expect(backend.status).toBe('healthy');
      expect(typeof backend.uptimeSeconds).toBe('number');
      expect(database.connected).toBe(true);
      expect(database.type).toContain('sqlite');

      expect(ai).toHaveProperty('configured');
      expect(ai).toHaveProperty('provider');
      expect(ai).toHaveProperty('model');
      expect(ai).not.toHaveProperty('apiKey');
      expect(ai).not.toHaveProperty('geminiApiKey');
    });
  });

  describe('User Management API', () => {
    it('returns all users without exposing password hashes', () => {
      const req: any = { user: adminUser };
      const res = mockResponse();

      adminController.getUsers(req, res);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);

      for (const u of res.body.data) {
        expect(u).toHaveProperty('id');
        expect(u).toHaveProperty('name');
        expect(u).toHaveProperty('email');
        expect(u).toHaveProperty('role');
        expect(u).not.toHaveProperty('password_hash');
      }
    });

    it('prevents an administrator from demoting or deleting themselves', () => {
      const selfReq: any = {
        user: adminUser,
        params: { id: String(adminUser.id) },
        body: { action: 'demote' },
      };
      const res1 = mockResponse();
      adminController.updateUserStatus(selfReq, res1);
      expect(res1.statusCode).toBe(400);
      expect(res1.body.error).toBeDefined();

      const res2 = mockResponse();
      adminController.deleteUser(selfReq, res2);
      expect(res2.statusCode).toBe(400);
      expect(res2.body.error).toBeDefined();
    });

    it('allows promoting and demoting a user account', () => {
      // Create a test user for role modification
      const testUser = userRepository.create({
        name: 'Role Switcher',
        email: 'roleswitch@example.com',
        password_hash: 'hash',
        role: 'user',
        currency: '₹',
      });

      // Promote to admin
      const promoteReq: any = {
        user: adminUser,
        params: { id: String(testUser.id) },
        body: { action: 'promote' },
      };
      const promoteRes = mockResponse();
      adminController.updateUserStatus(promoteReq, promoteRes);
      expect(promoteRes.statusCode).toBe(200);
      expect(promoteRes.body.data.role).toBe('admin');

      // Demote back to user
      const demoteReq: any = {
        user: adminUser,
        params: { id: String(testUser.id) },
        body: { action: 'demote' },
      };
      const demoteRes = mockResponse();
      adminController.updateUserStatus(demoteReq, demoteRes);
      expect(demoteRes.statusCode).toBe(200);
      expect(demoteRes.body.data.role).toBe('user');

      // Delete test user
      const deleteReq: any = {
        user: adminUser,
        params: { id: String(testUser.id) },
      };
      const deleteRes = mockResponse();
      adminController.deleteUser(deleteReq, deleteRes);
      expect(deleteRes.statusCode).toBe(200);
      expect(userRepository.findById(testUser.id)).toBeNull();
    });
  });

  describe('Categories Management API', () => {
    it('allows administrative category creation, update, and deletion', () => {
      const createReq: any = {
        user: adminUser,
        body: {
          name: 'Admin Test Category',
          type: 'expense',
          icon: 'Tag',
          color: '#10b981',
          is_default: 1,
        },
      };
      const createRes = mockResponse();
      adminController.createCategory(createReq, createRes);
      expect(createRes.statusCode).toBe(201);
      const createdId = createRes.body.data.id;
      expect(createdId).toBeDefined();

      // Update
      const updateReq: any = {
        user: adminUser,
        params: { id: String(createdId) },
        body: { name: 'Admin Test Updated', icon: 'Tag', color: '#3b82f6' },
      };
      const updateRes = mockResponse();
      adminController.updateCategory(updateReq, updateRes);
      expect(updateRes.statusCode).toBe(200);
      expect(updateRes.body.data.name).toBe('Admin Test Updated');

      // Delete
      const deleteReq: any = {
        user: adminUser,
        params: { id: String(createdId) },
      };
      const deleteRes = mockResponse();
      adminController.deleteCategory(deleteReq, deleteRes);
      expect(deleteRes.statusCode).toBe(200);
    });
  });

  describe('Audit Logs & Feedback subsystem states', () => {
    it('returns honest empty response for unconfigured audit logging', () => {
      const req: any = { user: adminUser };
      const res = mockResponse();
      adminController.getAuditLogs(req, res);
      expect(res.statusCode).toBe(200);
      expect(res.body.data.logs).toEqual([]);
      expect(res.body.data.note).toContain('No audit log storage is configured');
    });

    it('returns honest response identifying feedback as an unimplemented subsystem', () => {
      const req: any = { user: adminUser };
      const res = mockResponse();
      adminController.getFeedback(req, res);
      expect(res.statusCode).toBe(200);
      expect(res.body.data.items).toEqual([]);
      expect(res.body.data.note).toContain('No feedback/issue reporting subsystem exists');
    });
  });
});
