import { Router } from 'express';
import { savingsGoalController } from '../controllers/savingsGoalController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/', savingsGoalController.list);
router.post('/', savingsGoalController.create);
router.get('/:id', savingsGoalController.getById);
router.patch('/:id', savingsGoalController.update);
router.delete('/:id', savingsGoalController.delete);

export default router;
