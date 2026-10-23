import { createHash } from 'crypto';

/**
 * Notification parsing / classification rules for Automatic Expense Detection.
 *
 * This TypeScript module is the CANONICAL, UNIT-TESTED reference for the
 * parsing rules. The Android notification listener (Kotlin) mirrors these
 * rules locally on the device; see
 * client/native/android/NotificationParser.kt. Keeping a testable reference
 * lets us verify the rules on CI without an Android device.
 *
 * Privacy contract:
 *   * The parser receives already-extracted notification fields only.
 *   * It never returns raw notification text; only sanitized transaction
 *     fields plus two hashes (dedupeKey, contentHash).
 *   * Nothing here talks to a network or an AI provider.
 */

export type DetectionClassification =
  | 'payment_sent'
  | 'payment_received'
  | 'refund'
  | 'failed'
  | 'request'
  | 'promo'
  | 'balance'
  | 'unknown';

export type DetectionConfidence = 'low' | 'medium' | 'high';
export type PaymentDirection = 'outgoing' | 'incoming' | 'unknown';

export interface RawNotificationInput {
  /** Android package name of the posting app, e.g. com.phonepe.app */
  packageName: string;
  /** Human-readable app label, when available. */
  appLabel?: string;
  title?: string;
  text?: string;
  bigText?: string;
  subText?: string;
  /** Epoch milliseconds when the notification was posted. */
  postTime: number;
  /** Stable Android notification identity (package + tag + id). */
  notificationKey: string;
}

export interface ParsedDetection {
  isCandidate: boolean;
  classification: DetectionClassification;
  direction: PaymentDirection;
  amount: number | null;
  currency: string | null;
  merchant: string | null;
  occurredAt: string | null;
  sourceApp: string;
  sourceAppLabel: string | null;
  confidence: DetectionConfidence;
  dedupeKey: string;
  contentHash: string;
  suggestedCategoryName: string | null;
  paymentMethod: string | null;
  parserId: string;
  reason: string;
}

/**
 * Known payment / wallet / bank application package names.
 *
 * IMPORTANT: Only packages whose notification format has actually been handled
 * by the generic payment parser are listed. Add new entries only after
 * verifying the format against real notifications and adding a test.
 */
const KNOWN_PAYMENT_PACKAGES = new Set<string>([
  'com.google.android.apps.nbu.paisa.user', // Google Pay (Tez)
  'com.phonepe.app', // PhonePe
  'net.one97.paytm', // Paytm
  'in.org.npci.upiapp', // BHIM UPI
  'in.amazon.mShop.android.shopping', // Amazon (incl. Amazon Pay)
  'com.google.android.apps.messaging', // Google Messages (Bank SMS)
  'com.samsung.android.messaging', // Samsung Messages (Bank SMS)
  'com.android.mms', // Default Messaging (Bank SMS)
]);

const FAILED_PATTERNS = [
  /\bfail(ed|ure)?\b/i,
  /\bdeclin(ed|e)\b/i,
  /\bunsuccessful\b/i,
  /\bnot\s+successful\b/i,
  /\bcancell?ed\b/i,
  /\bcould\s+not\b/i,
  /\bunable\s+to\b/i,
];

const REFUND_PATTERNS = [/\brefund(ed)?\b/i, /\breversed\b/i, /\bmoney\s+back\b/i, /\bchargeback\b/i];

const REQUEST_PATTERNS = [
  /\brequest(ed|ing)?\b/i,
  /\bcollect\s+request\b/i,
  /\bpayment\s+request\b/i,
];

const PROMO_PATTERNS = [
  /\boffer\b/i,
  /\bdiscount\b/i,
  /\bcashback\s+(offer|up\s+to|upto)\b/i,
  /%\s*off/i,
  /\bcoupon\b/i,
  /\bwin\s/i,
  /\bscratch\s*card\b/i,
  /\breward\s+points?\b/i,
  /\bsale\b/i,
  /\bdeal\b/i,
];

const BALANCE_PATTERNS = [
  /\bbalance\b/i,
  /\bavailable\s+bal\b/i,
  /\ba\/c\s+bal\b/i,
  /\bavl\s+bal\b/i,
];

const INCOMING_PATTERNS = [
  /\breceived\b/i,
  /\bcredited\b/i,
  /\bdeposited\b/i,
  /\badded\s+to\b/i,
  /\bcredit\s+of\b/i,
];

const OUTGOING_PATTERNS = [
  /\bpaid\b/i,
  /\bpay(?:ment)?\s+(?:of|to|made)\b/i,
  /\bsent\b/i,
  /\bdebited\b/i,
  /\bspent\b/i,
  /\bpurchase[d]?\b/i,
  /\btransferred\b/i,
  /\bwithdrawn\b/i,
];

const PAYMENT_CONTEXT_PATTERNS = [
  /\bupi\b/i,
  /\bpaid\b/i,
  /\bdebited\b/i,
  /\bpayment\b/i,
  /\bpurchase\b/i,
  /\btransaction\b/i,
  /\bsent\b/i,
  /\bspent\b/i,
];

const MERCHANT_PATTERNS = [
  /(?:paid\s+to|sent\s+to|payment\s+to|transferred\s+to)\s+([A-Za-z0-9][\w .&'@-]{0,60}?)(?:\s+(?:via|using|through|on|ref|upi|txn)\b|[.,;]|$)/i,
  /\bto\s+([A-Za-z0-9][\w .&'@-]{1,60}?)(?:\s+(?:via|using|through|on|ref|upi|txn)\b|[.,;]|$)/i,
  /\bat\s+([A-Za-z0-9][\w .&'@-]{1,60}?)(?:\s+(?:via|using|through|on|ref|upi|txn)\b|[.,;]|$)/i,
];

const MERCHANT_STOPWORDS = new Set([
  'your',
  'the',
  'a',
  'an',
  'account',
  'upi',
  'bank',
  'payment',
  'successful',
  'successfully',
  'rs',
  'inr',
]);

const CURRENCY_TOKEN = '(?:₹|rs\\.?|inr|\\$|usd|€|eur|£|gbp)';
const AMOUNT_BEFORE = new RegExp(`(${CURRENCY_TOKEN})\\s?([0-9][0-9,]*(?:\\.[0-9]{1,2})?)`, 'i');
const AMOUNT_AFTER = new RegExp(`([0-9][0-9,]*(?:\\.[0-9]{1,2})?)\\s?(${CURRENCY_TOKEN})`, 'i');

const CATEGORY_RULES: Array<{ name: string; keywords: RegExp }> = [
  {
    name: 'Food & Dining',
    keywords:
      /(swiggy|zomato|dominos|pizza|restaurant|cafe|coffee|food|dining|eat|dunzo|bakery|kitchen|biryani)/i,
  },
  {
    name: 'Groceries',
    keywords: /(grocery|groceries|supermarket|bigbasket|blinkit|zepto|instamart|dmart|kirana)/i,
  },
  {
    name: 'Transportation',
    keywords: /(uber|ola|rapido|metro|cab|taxi|auto|fuel|petrol|diesel|railway|irctc|bus|toll|parking)/i,
  },
  {
    name: 'Utilities',
    keywords:
      /(electricity|water\s+bill|gas\s+bill|broadband|internet|recharge|mobile\s+bill|utility|airtel|jio|vodafone|vi\s+recharge|dth|bill\s+payment)/i,
  },
  {
    name: 'Healthcare',
    keywords: /(pharmacy|hospital|clinic|medical|medicine|apollo|1mg|pharmeasy|doctor|diagnostic|health)/i,
  },
  {
    name: 'Education & Books',
    keywords: /(school|college|tuition|udemy|coursera|course|book|education|exam|library|stationery)/i,
  },
  {
    name: 'Entertainment',
    keywords: /(netflix|spotify|prime\s+video|hotstar|movie|cinema|pvr|inox|game|gaming|bookmyshow)/i,
  },
  {
    name: 'Shopping & Electronics',
    keywords: /(amazon|flipkart|myntra|ajio|meesho|mall|shopping|electronics|croma|reliance\s+digital|lifestyle)/i,
  },
  {
    name: 'Housing & Rent',
    keywords: /(rent|landlord|housing|maintenance\s+charge|society)/i,
  },
  {
    name: 'Personal Care',
    keywords: /(salon|spa|barber|grooming|nykaa|cosmetic|personal\s+care)/i,
  },
];

function sha1(value: string): string {
  return createHash('sha1').update(value).digest('hex');
}

function combineText(input: RawNotificationInput): string {
  return [input.title, input.text, input.bigText, input.subText]
    .filter((part): part is string => typeof part === 'string' && part.length > 0)
    .join(' \u241F ')
    .trim();
}

function matchesAny(patterns: RegExp[], text: string): boolean {
  return patterns.some((re) => re.test(text));
}

function toCurrencySymbol(token: string): string {
  const t = token.toLowerCase();
  if (t === '$' || t === 'usd') return '$';
  if (t === '€' || t === 'eur') return '€';
  if (t === '£' || t === 'gbp') return '£';
  return '₹';
}

export function extractAmount(text: string): { amount: number; currency: string } | null {
  const before = AMOUNT_BEFORE.exec(text);
  if (before) {
    const value = parseFloat(before[2].replace(/,/g, ''));
    if (!isNaN(value) && value > 0) {
      return { amount: Math.round(value * 100) / 100, currency: toCurrencySymbol(before[1]) };
    }
  }
  const after = AMOUNT_AFTER.exec(text);
  if (after) {
    const value = parseFloat(after[1].replace(/,/g, ''));
    if (!isNaN(value) && value > 0) {
      return { amount: Math.round(value * 100) / 100, currency: toCurrencySymbol(after[2]) };
    }
  }
  return null;
}

export function extractMerchant(text: string): string | null {
  for (const re of MERCHANT_PATTERNS) {
    const match = re.exec(text);
    if (match && match[1]) {
      const candidate = match[1].trim().replace(/[,.;:]+$/, '');
      const normalized = candidate.toLowerCase();
      if (candidate.length >= 2 && !MERCHANT_STOPWORDS.has(normalized)) {
        return candidate.slice(0, 60);
      }
    }
  }
  return null;
}

export function suggestCategory(text: string, merchant: string | null): string | null {
  const haystack = `${merchant || ''} ${text}`;
  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.test(haystack)) {
      return rule.name;
    }
  }
  return null;
}

export function classify(text: string): DetectionClassification {
  if (matchesAny(FAILED_PATTERNS, text)) return 'failed';
  if (matchesAny(REFUND_PATTERNS, text)) return 'refund';
  if (matchesAny(REQUEST_PATTERNS, text)) return 'request';
  if (matchesAny(PROMO_PATTERNS, text)) return 'promo';
  if (matchesAny(INCOMING_PATTERNS, text)) return 'payment_received';
  if (matchesAny(OUTGOING_PATTERNS, text)) return 'payment_sent';
  if (matchesAny(BALANCE_PATTERNS, text)) return 'balance';
  return 'unknown';
}

function directionFor(classification: DetectionClassification): PaymentDirection {
  if (classification === 'payment_sent') return 'outgoing';
  if (classification === 'payment_received') return 'incoming';
  return 'unknown';
}

function isTrustedSource(input: RawNotificationInput): boolean {
  if (KNOWN_PAYMENT_PACKAGES.has(input.packageName)) return true;
  if (input.packageName.toLowerCase().includes('bank')) return true;
  if (input.appLabel && /bank|pay|wallet|upi|money/i.test(input.appLabel)) return true;
  return false;
}

function buildContentHash(
  input: RawNotificationInput,
  amount: number | null,
  merchant: string | null,
  classification: DetectionClassification,
  occurredAt: string | null
): string {
  const minute = occurredAt ? occurredAt.slice(0, 16) : '';
  return sha1(
    [input.packageName, classification, amount ?? '', (merchant || '').toLowerCase(), minute].join('|')
  );
}

/**
 * Parse a single notification. Returns a ParsedDetection describing whether it
 * is a candidate expense and, if so, the sanitized fields.
 */
export function parseNotification(input: RawNotificationInput): ParsedDetection {
  const text = combineText(input);
  const classification = classify(text);
  const direction = directionFor(classification);

  const amountInfo = extractAmount(text);
  const merchant = extractMerchant(text);
  const occurredAt = Number.isFinite(input.postTime) ? new Date(input.postTime).toISOString() : null;

  const dedupeKey = sha1(`${input.packageName}|${input.notificationKey}`);
  const contentHash = buildContentHash(input, amountInfo?.amount ?? null, merchant, classification, occurredAt);

  const base: ParsedDetection = {
    isCandidate: false,
    classification,
    direction,
    amount: amountInfo?.amount ?? null,
    currency: amountInfo?.currency ?? null,
    merchant,
    occurredAt,
    sourceApp: input.packageName,
    sourceAppLabel: input.appLabel || null,
    confidence: 'low',
    dedupeKey,
    contentHash,
    suggestedCategoryName: null,
    paymentMethod: null,
    parserId: 'generic-payment-v1',
    reason: 'not_a_candidate',
  };

  // Only a completed outgoing payment with a confidently parsed amount can
  // become a proposed expense. Everything else is ignored defensively.
  if (classification !== 'payment_sent') {
    base.reason = `ignored:${classification}`;
    return base;
  }

  if (!amountInfo) {
    base.reason = 'ignored:missing_amount';
    return base;
  }

  const trusted = isTrustedSource(input);
  const hasPaymentContext = matchesAny(PAYMENT_CONTEXT_PATTERNS, text);

  if (!trusted && !hasPaymentContext) {
    base.reason = 'ignored:insufficient_context';
    return base;
  }

  let confidence: DetectionConfidence = 'low';
  if (trusted && hasPaymentContext && merchant) confidence = 'high';
  else if (hasPaymentContext && amountInfo) confidence = 'medium';

  base.isCandidate = true;
  base.confidence = confidence;
  base.suggestedCategoryName = suggestCategory(text, merchant);
  base.paymentMethod = /upi/i.test(text) ? 'UPI' : null;
  base.reason = 'candidate';
  return base;
}
