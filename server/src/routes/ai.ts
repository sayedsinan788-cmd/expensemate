import { Router } from 'express';
import { aiController } from '../controllers/aiController';
import { requireAuth } from '../middleware/auth';
import { rateLimit } from '../middleware/rateLimit';

const router = Router();

router.use(requireAuth);

// Each AI call costs money, so cap the request rate per signed-in user.
const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: 'You are sending messages too quickly. Please wait a moment.',
  keyGenerator: (req) => `ai:${req.user?.id ?? req.ip ?? 'unknown'}`,
});

router.post('/chat', chatLimiter, aiController.chat);
router.get('/context', aiController.getFinancialContext);
router.get('/sessions', aiController.listSessions);
router.get('/sessions/:id/messages', aiController.getSessionMessages);
router.delete('/sessions/:id', aiController.deleteSession);

export default router;
