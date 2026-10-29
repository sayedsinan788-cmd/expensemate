export interface User {
  id: number;
  name: string;
  email: string;
  role: 'user' | 'admin';
  currency: string;
  created_at: string;
  updated_at?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface Category {
  id: number;
  name: string;
  type: 'income' | 'expense';
  icon: string;
  color: string;
  is_default: number;
  user_id?: number | null;
}

export interface Transaction {
  id: number;
  user_id: number;
  type: 'income' | 'expense';
  amount: number;
  category_id: number;
  description: string;
  transaction_date: string;
  created_at: string;
  category_name?: string;
  category_icon?: string;
  category_color?: string;
  source?: 'manual' | 'auto_detected';
  payment_method?: string | null;
  external_dedupe_key?: string | null;
}

export interface Budget {
  id: number;
  user_id: number;
  category_id: number;
  amount: number;
  period: 'monthly' | 'weekly';
  start_date: string;
  end_date: string;
  created_at: string;
  category_name?: string;
  category_icon?: string;
  category_color?: string;
  spent?: number;
  remaining?: number;
  percentage?: number;
}

export interface SavingsGoal {
  id: number;
  user_id: number;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date?: string;
  color: string;
  created_at: string;
  percentage?: number;
  remaining?: number;
}

export interface DashboardSummary {
  totals: {
    allTimeIncome: number;
    allTimeExpense: number;
    allTimeBalance: number;
    monthIncome: number;
    monthExpense: number;
    monthBalance: number;
  };
  recentTransactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  topCategories: Array<{
    id: number;
    name: string;
    color: string;
    icon: string;
    total_amount: number;
  }>;
}

export interface AnalyticsSummary {
  totalIncome: number;
  totalExpenses: number;
  netSavings: number;
  savingsRate: number;
  transactionCount: number;
  averageExpense: number;
}

export interface CategoryBreakdownItem {
  id: number;
  name: string;
  color: string;
  icon: string;
  total_amount: number;
  transaction_count: number;
  percentage: number;
}

export interface MonthlyTrendItem {
  month: string;
  income: number;
  expense: number;
  savings: number;
}

export interface AIChatSession {
  id: number;
  user_id: number;
  title: string;
  created_at: string;
}

export interface AIChatMessage {
  id: number;
  session_id: number;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export type DetectionStatus = 'pending_review' | 'confirmed' | 'dismissed';
export type DetectionConfidence = 'low' | 'medium' | 'high';
export type DetectionSource = 'manual' | 'auto_detected';

/**
 * A sanitized detection record. Only structured fields are ever stored — raw
 * notification text never leaves the device.
 */
export interface DetectedExpense {
  id: number;
  user_id: number;
  amount: number | null;
  currency: string;
  merchant: string | null;
  transaction_date: string | null;
  category_id: number | null;
  suggested_category_name: string | null;
  payment_method: string | null;
  source_app: string | null;
  source_app_label: string | null;
  detection_status: DetectionStatus;
  confidence: DetectionConfidence;
  dedupe_key: string;
  content_hash: string | null;
  parser_id: string | null;
  confirmed_transaction_id: number | null;
  created_at: string;
  updated_at: string;
  category_name?: string;
  category_icon?: string;
  category_color?: string;
}

export interface DetectionCounts {
  pending_review: number;
  confirmed: number;
  dismissed: number;
}

export interface IngestDetectedExpensePayload {
  amount: number | null;
  currency?: string;
  merchant?: string | null;
  transaction_date?: string | null;
  suggested_category_name?: string | null;
  payment_method?: string | null;
  source_app?: string | null;
  source_app_label?: string | null;
  confidence?: DetectionConfidence;
  dedupe_key: string;
  content_hash?: string | null;
  parser_id?: string | null;
}

export type FeedbackType = 'general' | 'bug' | 'feature' | 'improvement';
export type FeedbackStatus = 'pending' | 'reviewed' | 'resolved';

export interface FeedbackItem {
  id: number;
  user_id: number;
  user_name?: string;
  user_email?: string;
  type: FeedbackType;
  rating: number | null;
  message: string;
  status: FeedbackStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateFeedbackPayload {
  type: FeedbackType;
  rating?: number | null;
  message: string;
}

