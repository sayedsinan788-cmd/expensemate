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

export const detectionBridge = {
  isNativePlatform(): boolean {
    return !!capacitor()?.isNativePlatform?.();
  },

  isSupported(): boolean {
    return plugin() !== null;
  },

  async getStatus(): Promise<DetectionRuntimeStatus> {
    const p = plugin();
    if (!p) return UNAVAILABLE;
    try {
      return await p.getStatus();
    } catch {
      return { ...UNAVAILABLE, available: true };
    }
  },

  async requestPermission(): Promise<boolean> {
    const p = plugin();
    if (!p) return false;
    try {
      const res = await p.requestPermission();
      return !!res?.granted;
    } catch {
      return false;
    }
  },

  async setEnabled(enabled: boolean): Promise<DetectionRuntimeStatus> {
    const p = plugin();
    if (!p) return UNAVAILABLE;
    return p.setEnabled({ enabled });
  },

  async clearLocalData(): Promise<void> {
    await plugin()?.clearLocalData();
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
    if (!p) return { uploaded: 0, remaining: 0 };

    const { items } = await p.getQueuedDetections();
    let uploaded = 0;

    for (const item of items) {
      try {
        await api.detectedExpenses.ingest(toPayload(item));
        await p.ackDetection({ dedupeKey: item.dedupeKey });
        uploaded++;
      } catch {
        // Stop on the first failure; leave the rest queued for retry.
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
  },
};
