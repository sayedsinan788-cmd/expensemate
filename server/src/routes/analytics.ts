import { Router } from 'express';
import { analyticsController } from '../controllers/analyticsController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/summary', analyticsController.getSummary);
router.get('/category-breakdown', analyticsController.getCategoryBreakdown);
router.get('/trends', analyticsController.getTrends);

export default router;
