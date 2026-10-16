import { Router } from 'express';
import { transactionController } from '../controllers/transactionController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/', transactionController.list);
router.post('/', transactionController.create);
router.get('/:id', transactionController.getById);
router.patch('/:id', transactionController.update);
router.delete('/:id', transactionController.delete);

export default router;
