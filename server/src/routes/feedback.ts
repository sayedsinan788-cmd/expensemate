import { Router } from 'express';
import { feedbackController } from '../controllers/feedbackController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.post('/', feedbackController.create);
router.get('/my', feedbackController.getMyFeedback);

export default router;

