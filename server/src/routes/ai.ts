import { Router } from 'express';
import { aiController } from '../controllers/aiController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.post('/chat', aiController.chat);
router.get('/sessions', aiController.listSessions);
router.get('/sessions/:id/messages', aiController.getSessionMessages);
router.delete('/sessions/:id', aiController.deleteSession);

export default router;
