import { api } from './api';
import type { IngestDetectedExpensePayload, DetectionConfidence } from '../types';

/**
 * Bridge to the native `ExpenseDetector` Capacitor plugin.
 *
 * IMPORTANT: this module deliberately talks to the plugin through the global
 * `window.Capacitor` object rather than importing from `@capacitor/core`. That
 * keeps the plain web build working (and the browser gracefully reporting the
 * feature as unavailable) even before the Capacitor packages are installed.
 *
 * Privacy guarantee: the device side only ever hands us *sanitized* fields
 * (amount, merchant, date, source app). Raw notification text is never sent to
 * this bridge or to the server.
 */

export interface DetectionRuntimeStatus {
  available: boolean;
  enabled: boolean;
  permissionGranted: boolean;
  queuedCount: number;
}

export interface SanitizedDetection {
  amount: number | null;
  currency: string;
  merchant: string | null;
  transactionDate: string | null;
  suggestedCategoryName: string | null;
  paymentMethod: string | null;
  sourceApp: string;
  sourceAppLabel: string;
  confidence: DetectionConfidence;
  dedupeKey: string;
  contentHash: string | null;
  parserId: string;
}

/**
 * Native plugin contract. The Kotlin implementation must expose exactly these
 * methods (see docs/AUTOMATIC_EXPENSE_DETECTION.md).
 */
interface ExpenseDetectorPlugin {
  getStatus(): Promise<DetectionRuntimeStatus>;
  requestPermission(): Promise<{ granted: boolean }>;
  setEnabled(options: { enabled: boolean }): Promise<DetectionRuntimeStatus>;
  getQueuedDetections(): Promise<{ items: SanitizedDetection[] }>;
  ackDetection(options: { dedupeKey: string }): Promise<void>;
  clearLocalData(): Promise<void>;
  addListener(
    eventName: 'detection',
    cb: (item: SanitizedDetection) => void
  ): Promise<{ remove: () => Promise<void> | void }>;
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: Record<string, any>;
}

const UNAVAILABLE: DetectionRuntimeStatus = {
  available: false,
  enabled: false,
  permissionGranted: false,
  queuedCount: 0,
};

function capacitor(): CapacitorGlobal | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as any).Capacitor;
}

function plugin(): ExpenseDetectorPlugin | null {
  const cap = capacitor();
  if (!cap?.isNativePlatform?.()) return null;
  return (cap.Plugins?.ExpenseDetector as ExpenseDetectorPlugin) ?? null;
}

function toPayload(item: SanitizedDetection): IngestDetectedExpensePayload {
  return {
    amount: item.amount,
    currency: item.currency || '₹',
    merchant: item.merchant,
    transaction_date: item.transactionDate,
    suggested_category_name: item.suggestedCategoryName,
    payment_method: item.paymentMethod,
    source_app: item.sourceApp,
    source_app_label: item.sourceAppLabel,
    confidence: item.confidence,
    dedupe_key: item.dedupeKey,
    content_hash: item.contentHash,
    parser_id: item.parserId,
  };
}

const WEB_STORAGE_KEY = 'expensemate_detection_enabled';
const WEB_QUEUE_KEY = 'expensemate_detection_queue';

function getWebEnabled(): boolean {
  try {
    const val = localStorage.getItem(WEB_STORAGE_KEY);
    return val !== null ? val === 'true' : true;
  } catch {
    return true;
  }
}

function setWebEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(WEB_STORAGE_KEY, String(enabled));
  } catch {
    /* ignore */
  }
}

function getWebQueue(): SanitizedDetection[] {
  try {
    const raw = localStorage.getItem(WEB_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setWebQueue(items: SanitizedDetection[]): void {
  try {
    localStorage.setItem(WEB_QUEUE_KEY, JSON.stringify(items));
  } catch {
    /* ignore */
  }
}

const SAMPLE_DETECTIONS = [
  {
    merchant: 'Swiggy',
    amount: 389,
    currency: '₹',
    suggestedCategoryName: 'Food & Dining',
    paymentMethod: 'UPI (Google Pay)',
    sourceApp: 'com.google.android.apps.nbu.paisa.user',
    sourceAppLabel: 'Google Pay',
    confidence: 'high' as DetectionConfidence,
    parserId: 'upi-notification',
  },
  {
    merchant: 'Uber India',
    amount: 245,
    currency: '₹',
    suggestedCategoryName: 'Transportation',
    paymentMethod: 'UPI (PhonePe)',
    sourceApp: 'com.phonepe.app',
    sourceAppLabel: 'PhonePe',
    confidence: 'high' as DetectionConfidence,
    parserId: 'upi-notification',
  },
  {
    merchant: 'Amazon India',
    amount: 1499,
    currency: '₹',
    suggestedCategoryName: 'Shopping & Electronics',
    paymentMethod: 'Debit Card (HDFC)',
    sourceApp: 'com.snapwork.hdfc',
    sourceAppLabel: 'HDFC Bank',
    confidence: 'high' as DetectionConfidence,
    parserId: 'bank-notification',
  },
  {
    merchant: 'Starbucks Coffee',
    amount: 420,
    currency: '₹',
    suggestedCategoryName: 'Food & Dining',
    paymentMethod: 'UPI (Paytm)',
    sourceApp: 'net.one97.paytm',
    sourceAppLabel: 'Paytm',
    confidence: 'high' as DetectionConfidence,
    parserId: 'upi-notification',
  },
  {
    merchant: 'Netflix Subscription',
    amount: 649,
    currency: '₹',
    suggestedCategoryName: 'Entertainment',
    paymentMethod: 'Auto-Debit',
    sourceApp: 'com.sbi.upi',
    sourceAppLabel: 'SBI YONO',
    confidence: 'high' as DetectionConfidence,
    parserId: 'bank-notification',
  },
  {
    merchant: 'Apollo Pharmacy',
    amount: 540,
    currency: '₹',
    suggestedCategoryName: 'Healthcare',
    paymentMethod: 'Bank SMS (SBI Card)',
    sourceApp: 'com.google.android.apps.messaging',
    sourceAppLabel: 'Bank SMS (Messages)',
    confidence: 'high' as DetectionConfidence,
    parserId: 'bank-sms-notification',
  },
];

export const detectionBridge = {
  isNativePlatform(): boolean {
    return !!capacitor()?.isNativePlatform?.();
  },

  isSupported(): boolean {
    return true; // Supported natively on Android, and via Web Simulation on browser
  },

  isWebSimulation(): boolean {
    return plugin() === null;
  },

  async getStatus(): Promise<DetectionRuntimeStatus> {
    const p = plugin();
    if (!p) {
      return {
        available: true,
        enabled: getWebEnabled(),
        permissionGranted: true,
        queuedCount: getWebQueue().length,
      };
    }
    try {
      return await p.getStatus();
    } catch {
      return { ...UNAVAILABLE, available: true };
    }
  },

  async requestPermission(): Promise<boolean> {
    const p = plugin();
    if (!p) return true;
    try {
      const res = await p.requestPermission();
      return !!res?.granted;
    } catch {
      return false;
    }
  },

  async setEnabled(enabled: boolean): Promise<DetectionRuntimeStatus> {
    const p = plugin();
    if (!p) {
      setWebEnabled(enabled);
      return {
        available: true,
        enabled,
        permissionGranted: true,
        queuedCount: getWebQueue().length,
      };
    }
    return p.setEnabled({ enabled });
  },

  async clearLocalData(): Promise<void> {
    const p = plugin();
    if (p) {
      await p.clearLocalData();
    } else {
      setWebQueue([]);
    }
  },

  /** Subscribe to live detection events. Returns an unsubscribe function. */
  async addDetectionListener(cb: (item: SanitizedDetection) => void): Promise<() => void> {
    const p = plugin();
    if (!p) return () => undefined;
    const handle = await p.addListener('detection', cb);
    return () => {
      void handle?.remove?.();
    };
  },

  /**
   * Drain locally-queued detections into the server.
   *
   * Each record is acked (removed from the device queue) ONLY after the server
   * accepts it, so a network failure never loses a detection — it simply stays
   * queued and is retried on the next sync / app launch.
   */
  async syncPending(): Promise<{ uploaded: number; remaining: number }> {
    const p = plugin();
    if (p) {
      const { items } = await p.getQueuedDetections();
      let uploaded = 0;

      for (const item of items) {
        try {
          await api.detectedExpenses.ingest(toPayload(item));
          await p.ackDetection({ dedupeKey: item.dedupeKey });
          uploaded++;
        } catch {
          break;
        }
      }

      let remaining = items.length - uploaded;
      try {
        const status = await p.getStatus();
        remaining = status.queuedCount;
      } catch {
        // fall back to computed value
      }
      return { uploaded, remaining };
    }

    // Web simulation mode
    const items = getWebQueue();
    let uploaded = 0;
    const remainingItems: SanitizedDetection[] = [];

    for (const item of items) {
      try {
        await api.detectedExpenses.ingest(toPayload(item));
        uploaded++;
      } catch {
        remainingItems.push(item);
      }
    }

    setWebQueue(remainingItems);
    return { uploaded, remaining: remainingItems.length };
  },

  /**
   * Simulate an incoming payment notification in web mode and ingest it to the backend.
   */
  async simulateNotification(custom?: Partial<SanitizedDetection>): Promise<SanitizedDetection> {
    const template = SAMPLE_DETECTIONS[Math.floor(Math.random() * SAMPLE_DETECTIONS.length)];
    const now = new Date();
    const item: SanitizedDetection = {
      amount: custom?.amount ?? template.amount,
      currency: custom?.currency ?? template.currency,
      merchant: custom?.merchant ?? template.merchant,
      transactionDate: custom?.transactionDate ?? now.toISOString().split('T')[0],
      suggestedCategoryName: custom?.suggestedCategoryName ?? template.suggestedCategoryName,
      paymentMethod: custom?.paymentMethod ?? template.paymentMethod,
      sourceApp: custom?.sourceApp ?? template.sourceApp,
      sourceAppLabel: custom?.sourceAppLabel ?? template.sourceAppLabel,
      confidence: custom?.confidence ?? template.confidence,
      dedupeKey: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      contentHash: null,
      parserId: custom?.parserId ?? template.parserId,
    };

    // Ingest into the API backend
    await api.detectedExpenses.ingest(toPayload(item));
    return item;
  },
};
