import { describe, it, expect, beforeAll } from 'vitest';
import { initDatabase, execute, queryOne } from '../src/config/database';
import { runMigrations } from '../src/database/migrate';
import { feedbackRepository } from '../src/repositories/feedbackRepository';
import { feedbackController } from '../src/controllers/feedbackController';
import { adminController } from '../src/controllers/adminController';

describe('User Feedback & Admin Monitoring Test Suite', () => {
  const USER_ALPHA_ID = 301;
  const USER_BETA_ID = 302;
  const ADMIN_ID = 303;

  beforeAll(async () => {
    await initDatabase();
    await runMigrations();

    // Clean tables for clean test state
    execute('DELETE FROM feedback');
    execute('DELETE FROM users');

    // Create users
    execute(
      'INSERT INTO users (id, name, email, password_hash, role, currency) VALUES (?, ?, ?, ?, ?, ?)',
      [USER_ALPHA_ID, 'Alice Alpha', 'alice.alpha@test.com', 'dummyhash', 'user', '₹']
    );
    execute(
      'INSERT INTO users (id, name, email, password_hash, role, currency) VALUES (?, ?, ?, ?, ?, ?)',
      [USER_BETA_ID, 'Bob Beta', 'bob.beta@test.com', 'dummyhash', 'user', '₹']
    );
    execute(
      'INSERT INTO users (id, name, email, password_hash, role, currency) VALUES (?, ?, ?, ?, ?, ?)',
      [ADMIN_ID, 'Admin User', 'admin.master@test.com', 'dummyhash', 'admin', '₹']
    );
  });

  describe('User Feedback Submission & Validation', () => {
    it('allows authenticated user to submit feedback with rating and category', () => {
      const feedback = feedbackRepository.create(USER_ALPHA_ID, {
        type: 'bug',
        rating: 4,
        message: 'Charts take 2 seconds to load on monthly view.',
      });

      expect(feedback.id).toBeDefined();
      expect(feedback.user_id).toBe(USER_ALPHA_ID);
      expect(feedback.user_name).toBe('Alice Alpha');
      expect(feedback.type).toBe('bug');
      expect(feedback.rating).toBe(4);
      expect(feedback.message).toBe('Charts take 2 seconds to load on monthly view.');
      expect(feedback.status).toBe('pending');
      expect(feedback.admin_notes).toBeNull();
    });

    it('rejects feedback creation when message is empty or whitespace via controller', () => {
      let statusCode = 0;
      let jsonBody: any = null;

      const fakeReq: any = {
        user: { id: USER_ALPHA_ID, role: 'user' },
        body: { type: 'general', message: '   ' },
      };
      const fakeRes: any = {
        status: (code: number) => {
          statusCode = code;
          return fakeRes;
        },
        json: (data: any) => {
          jsonBody = data;
          return fakeRes;
        },
      };

      feedbackController.create(fakeReq, fakeRes);
      expect(statusCode).toBe(400);
      expect(jsonBody.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects unauthenticated feedback submission', () => {
      let statusCode = 0;
      let jsonBody: any = null;

      const fakeReq: any = {
        user: undefined,
        body: { type: 'general', message: 'Good app' },
      };
      const fakeRes: any = {
        status: (code: number) => {
          statusCode = code;
          return fakeRes;
        },
        json: (data: any) => {
          jsonBody = data;
          return fakeRes;
        },
      };

      feedbackController.create(fakeReq, fakeRes);
      expect(statusCode).toBe(401);
      expect(jsonBody.error.code).toBe('UNAUTHORIZED');
    });

    it('isolates user feedback history: Bob does not see Alice feedback', () => {
      // Add Bob's feedback
      feedbackRepository.create(USER_BETA_ID, {
        type: 'feature',
        rating: 5,
        message: 'Add dark mode toggle to the quick menu.',
      });

      const aliceFeedbacks = feedbackRepository.findByUser(USER_ALPHA_ID);
      expect(aliceFeedbacks.length).toBe(1);
      expect(aliceFeedbacks[0].message).toContain('Charts take 2 seconds');

      const bobFeedbacks = feedbackRepository.findByUser(USER_BETA_ID);
      expect(bobFeedbacks.length).toBe(1);
      expect(bobFeedbacks[0].message).toContain('Add dark mode toggle');
    });
  });

  describe('Admin Feedback Monitoring & Management', () => {
    it('allows admin to list all feedbacks with submitter info and filtering', () => {
      let statusCode = 0;
      let jsonBody: any = null;

      const fakeReq: any = {
        user: { id: ADMIN_ID, role: 'admin' },
        query: { status: 'all', type: 'all' },
      };
      const fakeRes: any = {
        status: (code: number) => {
          statusCode = code;
          return fakeRes;
        },
        json: (data: any) => {
          jsonBody = data;
          return fakeRes;
        },
      };

      adminController.getFeedback(fakeReq, fakeRes);
      expect(statusCode).toBe(200);
      expect(jsonBody.success).toBe(true);
      expect(jsonBody.data.items.length).toBe(2);

      // Filter by type = 'bug'
      const bugItems = feedbackRepository.findAll({ type: 'bug' });
      expect(bugItems.length).toBe(1);
      expect(bugItems[0].type).toBe('bug');
      expect(bugItems[0].user_name).toBe('Alice Alpha');

      // Search by keyword
      const searchItems = feedbackRepository.findAll({ search: 'dark mode' });
      expect(searchItems.length).toBe(1);
      expect(searchItems[0].user_name).toBe('Bob Beta');
    });

    it('allows admin to update status and attach admin resolution notes', () => {
      const aliceFeedback = feedbackRepository.findByUser(USER_ALPHA_ID)[0];

      let statusCode = 0;
      let jsonBody: any = null;

      const fakeReq: any = {
        params: { id: String(aliceFeedback.id) },
        body: {
          status: 'resolved',
          admin_notes: 'Optimized chart query in v1.3 release.',
        },
      };
      const fakeRes: any = {
        status: (code: number) => {
          statusCode = code;
          return fakeRes;
        },
        json: (data: any) => {
          jsonBody = data;
          return fakeRes;
        },
      };

      adminController.updateFeedbackStatus(fakeReq, fakeRes);
      expect(statusCode).toBe(200);
      expect(jsonBody.data.status).toBe('resolved');
      expect(jsonBody.data.admin_notes).toBe('Optimized chart query in v1.3 release.');

      // Check that Alice can now see the admin resolution note in her history
      const refreshedAlice = feedbackRepository.findByUser(USER_ALPHA_ID)[0];
      expect(refreshedAlice.status).toBe('resolved');
      expect(refreshedAlice.admin_notes).toBe('Optimized chart query in v1.3 release.');
    });

    it('allows admin to delete feedback', () => {
      const bobFeedback = feedbackRepository.findByUser(USER_BETA_ID)[0];

      let statusCode = 0;
      let jsonBody: any = null;

      const fakeReq: any = {
        params: { id: String(bobFeedback.id) },
      };
      const fakeRes: any = {
        status: (code: number) => {
          statusCode = code;
          return fakeRes;
        },
        json: (data: any) => {
          jsonBody = data;
          return fakeRes;
        },
      };

      adminController.deleteFeedback(fakeReq, fakeRes);
      expect(statusCode).toBe(200);

      const remaining = feedbackRepository.findByUser(USER_BETA_ID);
      expect(remaining.length).toBe(0);
    });

    it('cascades delete: deleting user deletes their feedback', () => {
      // Create feedback for Alice
      const fb = feedbackRepository.create(USER_ALPHA_ID, {
        type: 'improvement',
        message: 'Temporary feedback',
      });
      expect(feedbackRepository.findById(fb.id)).not.toBeNull();

      // Delete Alice user
      execute('DELETE FROM users WHERE id = ?', [USER_ALPHA_ID]);

      // Feedback must be gone due to ON DELETE CASCADE
      expect(feedbackRepository.findById(fb.id)).toBeNull();
    });
  });
});

