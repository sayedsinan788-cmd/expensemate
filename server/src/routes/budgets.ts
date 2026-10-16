import { Router } from 'express';
import { budgetController } from '../controllers/budgetController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/', budgetController.list);
router.post('/', budgetController.create);
router.get('/:id', budgetController.getById);
router.patch('/:id', budgetController.update);
router.delete('/:id', budgetController.delete);

export default router;
