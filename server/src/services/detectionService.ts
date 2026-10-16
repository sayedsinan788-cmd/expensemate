import { detectedExpenseRepository, DetectedExpenseEntity, DetectionConfidence } from '../repositories/detectedExpenseRepository';
import { transactionRepository } from '../repositories/transactionRepository';
import { categoryRepository } from '../repositories/categoryRepository';

/**
 * Business logic for Automatic Expense Detection.
 *
 * Security / validation contract:
 *   * user_id always comes from the authenticated session, never the client.
 *   * Confirming a detection creates a normal `transactions` row with
 *     source='auto_detected' and the detection's dedupe key, so the same
 *     payment can never be recorded twice (the confirmed transaction is
 *     looked up by dedupe key first).
 *   * Raw notification text is never accepted or stored.
 */

export const ALLOWED_CURRENCIES = ['₹', '$', '€', '£', '¥'];
const CONFIDENCE_VALUES: DetectionConfidence[] = ['low', 'medium', 'high'];

export interface IngestDetectionPayload {
  amount?: number | string | null;
  currency?: string | null;
  merchant?: string | null;
  transaction_date?: string | null;
  category_id?: number | null;
  suggested_category_name?: string | null;
  payment_method?: string | null;
  source_app?: string | null;
  source_app_label?: string | null;
  confidence?: string | null;
  dedupe_key?: string | null;
  content_hash?: string | null;
  parser_id?: string | null;
}

const NAME_ALIASES: Record<string, string> = {
  transport: 'Transportation',
  transportation: 'Transportation',
  food: 'Food & Dining',
  'food & dining': 'Food & Dining',
  dining: 'Food & Dining',
  shopping: 'Shopping & Electronics',
  'bills & utilities': 'Utilities',
  bills: 'Utilities',
  utilities: 'Utilities',
  healthcare: 'Healthcare',
  health: 'Healthcare',
  education: 'Education & Books',
  entertainment: 'Entertainment',
  other: 'Other Expenses',
  uncategorized: 'Other Expenses',
};

export function sanitizeString(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

function normalizeKey(value: string | null | undefined): string {
  return (value || '').trim().toLowerCase();
}

/**
 * Resolve a suggested category name (from the device parser) to an existing
 * accessible category id. Never throws; returns null when nothing matches so
 * the user can choose during review.
 */
export function resolveSuggestedCategoryId(userId: number, suggestedName: string | null): number | null {
  if (!suggestedName) return null;
  const target = NAME_ALIASES[normalizeKey(suggestedName)] || suggestedName.trim();
  const categories = categoryRepository.findAccessible(userId, 'expense');
  const exact = categories.find((c) => normalizeKey(c.name) === normalizeKey(target));
  if (exact) return exact.id;
  // Fallback: the app's catch-all expense category.
  const fallback = categories.find((c) => /other/i.test(c.name));
  return fallback ? fallback.id : null;
}

export const detectionService = {
  ingest(userId: number, payload: IngestDetectionPayload): { record: DetectedExpenseEntity; created: boolean } {
    const dedupeKey = sanitizeString(payload.dedupe_key, 128);
    if (!dedupeKey) {
      throw new Error('VALIDATION:dedupe_key');
    }

    let amount: number | null = null;
    if (payload.amount !== undefined && payload.amount !== null && payload.amount !== '') {
      const parsed = typeof payload.amount === 'number' ? payload.amount : parseFloat(String(payload.amount));
      if (isNaN(parsed) || parsed <= 0) {
        throw new Error('VALIDATION:amount');
      }
      amount = Math.round(parsed * 100) / 100;
    }

    const currency = ALLOWED_CURRENCIES.includes(String(payload.currency))
      ? String(payload.currency)
      : '₹';

    const confidence = CONFIDENCE_VALUES.includes(payload.confidence as DetectionConfidence)
      ? (payload.confidence as DetectionConfidence)
      : 'low';

    const suggestedName = sanitizeString(payload.suggested_category_name, 60);

    let categoryId: number | null = null;
    if (payload.category_id !== undefined && payload.category_id !== null) {
      const parsedCat = parseInt(String(payload.category_id), 10);
      const cat = !isNaN(parsedCat) ? categoryRepository.findById(parsedCat) : null;
      if (cat && cat.type === 'expense') categoryId = cat.id;
    }
    if (categoryId === null) {
      categoryId = resolveSuggestedCategoryId(userId, suggestedName);
    }

    return detectedExpenseRepository.upsert(userId, {
      amount,
      currency,
      merchant: sanitizeString(payload.merchant, 80),
      transaction_date: sanitizeString(payload.transaction_date, 30),
      category_id: categoryId,
      suggested_category_name: suggestedName,
      payment_method: sanitizeString(payload.payment_method, 40),
      source_app: sanitizeString(payload.source_app, 120),
      source_app_label: sanitizeString(payload.source_app_label, 80),
      confidence,
      dedupe_key: dedupeKey,
      content_hash: sanitizeString(payload.content_hash, 128),
      parser_id: sanitizeString(payload.parser_id, 60),
    });
  },

  /**
   * Confirm a pending detection, promoting it into the normal transaction
   * history. Idempotent: confirming twice returns the same transaction.
   */
  confirm(
    userId: number,
    id: number,
    overrides: {
      amount?: number;
      merchant?: string | null;
      transaction_date?: string | null;
      category_id?: number | null;
      payment_method?: string | null;
      description?: string | null;
    } = {}
  ): { detected: DetectedExpenseEntity; transactionId: number; alreadyConfirmed: boolean } {
    const record = detectedExpenseRepository.findByIdAndUser(id, userId);
    if (!record) {
      throw new Error('NOT_FOUND');
    }

    // If already confirmed, return the linked transaction (idempotent).
    if (record.detection_status === 'confirmed' && record.confirmed_transaction_id) {
      return { detected: record, transactionId: record.confirmed_transaction_id, alreadyConfirmed: true };
    }

    // Guard against a transaction already existing for this payment.
    const existingTx = transactionRepository.findByDedupeKey(userId, record.dedupe_key);
    if (existingTx) {
      const detected = detectedExpenseRepository.setStatus(id, userId, 'confirmed', existingTx.id) || record;
      return { detected, transactionId: existingTx.id, alreadyConfirmed: true };
    }

    const amount = overrides.amount !== undefined ? overrides.amount : record.amount;
    if (amount === undefined || amount === null || isNaN(amount) || amount <= 0) {
      throw new Error('VALIDATION:amount');
    }

    let categoryId = overrides.category_id ?? record.category_id ?? null;
    if (categoryId === null) {
      categoryId = resolveSuggestedCategoryId(
        userId,
        overrides.category_id === undefined ? record.suggested_category_name : null
      );
    }
    if (categoryId === null) {
      throw new Error('VALIDATION:category_id');
    }
    const category = categoryRepository.findById(categoryId);
    if (!category || category.type !== 'expense') {
      throw new Error('VALIDATION:category_id');
    }

    const date =
      sanitizeString(overrides.transaction_date, 30) ||
      record.transaction_date ||
      new Date().toISOString().split('T')[0];

    const merchant = overrides.merchant !== undefined ? overrides.merchant : record.merchant;

    const tx = transactionRepository.create(userId, {
      type: 'expense',
      amount,
      category_id: categoryId,
      description: merchant || 'Detected expense',
      transaction_date: date,
      source: 'auto_detected',
      payment_method:
        overrides.payment_method !== undefined ? overrides.payment_method : record.payment_method,
      external_dedupe_key: record.dedupe_key,
    });

    const detected = detectedExpenseRepository.setStatus(id, userId, 'confirmed', tx.id) || record;
    return { detected, transactionId: tx.id, alreadyConfirmed: false };
  },

  dismiss(userId: number, id: number): DetectedExpenseEntity {
    const record = detectedExpenseRepository.findByIdAndUser(id, userId);
    if (!record) throw new Error('NOT_FOUND');
    if (record.detection_status === 'confirmed') {
      throw new Error('CONFLICT:already_confirmed');
    }
    return detectedExpenseRepository.setStatus(id, userId, 'dismissed', null) || record;
  },

  update(
    userId: number,
    id: number,
    data: {
      amount?: number;
      merchant?: string | null;
      transaction_date?: string | null;
      category_id?: number | null;
      payment_method?: string | null;
    }
  ): DetectedExpenseEntity {
    const record = detectedExpenseRepository.findByIdAndUser(id, userId);
    if (!record) throw new Error('NOT_FOUND');
    if (record.detection_status !== 'pending_review') {
      throw new Error('CONFLICT:not_pending');
    }

    const patch: any = {};
    if (data.amount !== undefined) {
      if (isNaN(data.amount) || data.amount <= 0) throw new Error('VALIDATION:amount');
      patch.amount = Math.round(data.amount * 100) / 100;
    }
    if (data.merchant !== undefined) patch.merchant = sanitizeString(data.merchant, 80);
    if (data.transaction_date !== undefined) patch.transaction_date = sanitizeString(data.transaction_date, 30);
    if (data.category_id !== undefined && data.category_id !== null) {
      const cat = categoryRepository.findById(data.category_id);
      if (!cat || cat.type !== 'expense') throw new Error('VALIDATION:category_id');
      patch.category_id = data.category_id;
    }
    if (data.payment_method !== undefined) patch.payment_method = sanitizeString(data.payment_method, 40);

    return detectedExpenseRepository.update(id, userId, patch) || record;
  },
};
