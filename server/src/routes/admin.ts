import { Router } from 'express';
import { adminController } from '../controllers/adminController';
import { requireAuth, requireAdmin } from '../middleware/auth';

const router = Router();

// Secure all admin routes with authentication and admin role check
router.use(requireAuth, requireAdmin);

router.get('/overview', adminController.getOverview);
router.get('/users', adminController.getUsers);
router.patch('/users/:id/status', adminController.updateUserStatus);
router.delete('/users/:id', adminController.deleteUser);
router.get('/categories', adminController.getCategories);
router.post('/categories', adminController.createCategory);
router.patch('/categories/:id', adminController.updateCategory);
router.delete('/categories/:id', adminController.deleteCategory);
router.get('/stats', adminController.getStats);
router.get('/system/health', adminController.getSystemHealth);
router.post('/ai/test', adminController.testAIConnection);
router.post('/backup/create', adminController.createBackup);
router.get('/audit-logs', adminController.getAuditLogs);
router.get('/feedback', adminController.getFeedback);
router.patch('/feedback/:id/status', adminController.updateFeedbackStatus);
router.delete('/feedback/:id', adminController.deleteFeedback);

export default router;

