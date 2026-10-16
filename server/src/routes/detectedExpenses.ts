import { Router } from 'express';
import { detectedExpenseController } from '../controllers/detectedExpenseController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/', detectedExpenseController.list);
router.post('/', detectedExpenseController.create);
router.delete('/clear', detectedExpenseController.clear);
router.get('/:id', detectedExpenseController.getById);
router.patch('/:id', detectedExpenseController.update);
router.post('/:id/confirm', detectedExpenseController.confirm);
router.post('/:id/dismiss', detectedExpenseController.dismiss);
router.delete('/:id', detectedExpenseController.remove);

export default router;
