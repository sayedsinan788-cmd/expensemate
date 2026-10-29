import { Router } from 'express';
import authRoutes from './auth';
import dashboardRoutes from './dashboard';
import transactionRoutes from './transactions';
import categoryRoutes from './categories';
import budgetRoutes from './budgets';
import savingsGoalRoutes from './savingsGoals';
import analyticsRoutes from './analytics';
import aiRoutes from './ai';
import adminRoutes from './admin';
import detectedExpenseRoutes from './detectedExpenses';
import feedbackRoutes from './feedback';

const router = Router();

router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/transactions', transactionRoutes);
router.use('/categories', categoryRoutes);
router.use('/budgets', budgetRoutes);
router.use('/savings-goals', savingsGoalRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/ai', aiRoutes);
router.use('/admin', adminRoutes);
router.use('/detected-expenses', detectedExpenseRoutes);
router.use('/feedback', feedbackRoutes);

export default router;
